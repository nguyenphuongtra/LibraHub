using LibraryManagementSystem_BE.DTOs.Books;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services
{
    public class BookService : IBookService
    {
        private readonly IBookRepository _bookRepository;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IPublisherRepository _publisherRepository;
        private readonly ApplicationDbContext _context;

        public BookService(
            IBookRepository bookRepository,
            ICategoryRepository categoryRepository,
            IPublisherRepository publisherRepository,
            ApplicationDbContext context)
        {
            _bookRepository = bookRepository;
            _categoryRepository = categoryRepository;
            _publisherRepository = publisherRepository;
            _context = context;
        }

        public async Task<(IEnumerable<BookResponseDto> Items, int Total)> GetAllAsync(
            string? keyword = null,
            Guid? categoryId = null,
            Guid? publisherId = null,
            Guid? authorId = null,
            string? sortBy = null,
            string? sortDirection = null,
            int page = 1,
            int pageSize = 20)
        {
            var (books, total) = await _bookRepository.GetAllAsync(
                string.IsNullOrWhiteSpace(keyword) ? null : keyword.Trim(),
                categoryId,
                publisherId,
                authorId,
                sortBy,
                sortDirection,
                page,
                pageSize);
            var entities = books.ToList();
            var copyCounts = await GetCopyCountsAsync(entities.Select(book => book.Id));
            return (entities.Select(book => MapToResponseDto(book, copyCounts.GetValueOrDefault(book.Id))), total);
        }

        public async Task<BookResponseDto?> GetByIdAsync(Guid id)
        {
            var book = await _bookRepository.GetByIdAsync(id);

            if (book is null) return null;
            var copyCounts = await GetCopyCountsAsync([book.Id]);
            return MapToResponseDto(book, copyCounts.GetValueOrDefault(book.Id));
        }

        public async Task<BookResponseDto> CreateAsync(BookCreateDto dto)
        {
            dto.AuthorIds ??= new List<Guid>();
            await ValidateAsync(
                dto.ISBN,
                dto.Title,
                dto.PublicationYear,
                dto.PageCount,
                dto.CategoryId,
                dto.PublisherId,
                dto.Status,
                dto.AuthorIds);

            if (await _bookRepository.GetByIsbnAsync(dto.ISBN.Trim()) is not null)
            {
                throw new InvalidOperationException(
                    $"Book with ISBN '{dto.ISBN}' already exists.");
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();
            var book = new Book
            {
                Id = Guid.NewGuid(),
                CreatedAt = DateTime.UtcNow
            };

            Apply(book, dto);

            await _bookRepository.AddAsync(book);
            await _bookRepository.SaveChangesAsync();
            await ReplaceAuthorsAsync(book.Id, dto.AuthorIds);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return (await GetByIdAsync(book.Id))!;
        }

        public async Task<BookResponseDto> UpdateAsync(
            Guid id,
            BookUpdateDto dto)
        {
            var book = await _bookRepository.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("Book not found.");

            dto.AuthorIds ??= new List<Guid>();

            await ValidateAsync(
                dto.ISBN,
                dto.Title,
                dto.PublicationYear,
                dto.PageCount,
                dto.CategoryId,
                dto.PublisherId,
                dto.Status,
                dto.AuthorIds);

            var duplicate = await _bookRepository.GetByIsbnAsync(dto.ISBN.Trim());

            if (duplicate is not null && duplicate.Id != id)
            {
                throw new InvalidOperationException(
                    $"Book with ISBN '{dto.ISBN}' already exists.");
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();
            Apply(book, dto);

            book.UpdatedAt = DateTime.UtcNow;

            await _bookRepository.UpdateAsync(book);
            await _bookRepository.SaveChangesAsync();
            await ReplaceAuthorsAsync(book.Id, dto.AuthorIds);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return (await GetByIdAsync(id))!;
        }

        public async Task DeleteAsync(Guid id)
        {
            var book = await _bookRepository.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("Book not found.");

            var hasBusinessReferences = await _context.BookCopies.AnyAsync(copy => copy.BookId == id) ||
                await _context.BorrowingDetails.AnyAsync(detail => detail.BookCopy.BookId == id) ||
                await _context.Reservations.AnyAsync(reservation => reservation.BookId == id) ||
                await _context.ImportDetails.AnyAsync(detail => detail.BookId == id) ||
                await _context.Reviews.AnyAsync(review => review.BookId == id);
            if (hasBusinessReferences)
                throw new InvalidOperationException("This book has inventory or circulation history and cannot be removed.");

            book.DeletedAt = DateTime.UtcNow;

            await _bookRepository.UpdateAsync(book);
            await _bookRepository.SaveChangesAsync();
        }

        private async Task ValidateAsync(
            string isbn,
            string title,
            short publicationYear,
            int pageCount,
            Guid categoryId,
            Guid? publisherId,
            string status,
            IReadOnlyCollection<Guid> authorIds)
        {
            if (string.IsNullOrWhiteSpace(isbn) ||
                string.IsNullOrWhiteSpace(title))
            {
                throw new ArgumentException(
                    "ISBN and title are required.");
            }

            if (publicationYear < 1 ||
                publicationYear > DateTime.UtcNow.Year)
            {
                throw new ArgumentException(
                    "Publication year is invalid.");
            }

            if (pageCount < 1)
            {
                throw new ArgumentException(
                    "Page count must be greater than zero.");
            }

            if (string.IsNullOrWhiteSpace(status))
            {
                throw new ArgumentException(
                    "Book status is required.");
            }

            if (await _categoryRepository.GetByIdAsync(categoryId) is null)
            {
                throw new ArgumentException(
                    "Category not found.");
            }

            if (publisherId.HasValue && await _publisherRepository.GetByIdAsync(publisherId.Value) is null)
            {
                throw new ArgumentException(
                    "Publisher not found.");
            }

            if (authorIds.Any(id => id == Guid.Empty) || authorIds.Distinct().Count() != authorIds.Count)
                throw new ArgumentException("Author IDs must be valid and unique.");
            var validAuthorCount = await _context.Authors.CountAsync(author =>
                authorIds.Contains(author.Id) && author.DeletedAt == null);
            if (validAuthorCount != authorIds.Count)
                throw new ArgumentException("One or more authors were not found or are inactive.");
        }

        private async Task ReplaceAuthorsAsync(Guid bookId, IReadOnlyCollection<Guid> authorIds)
        {
            var existingLinks = await _context.BookAuthors.Where(link => link.BookId == bookId).ToListAsync();
            _context.BookAuthors.RemoveRange(existingLinks);
            if (authorIds.Count > 0)
                await _context.BookAuthors.AddRangeAsync(authorIds.Select(authorId => new BookAuthor
                {
                    BookId = bookId,
                    AuthorId = authorId
                }));
        }

        private async Task<Dictionary<Guid, (int Total, int Available)>> GetCopyCountsAsync(IEnumerable<Guid> bookIds)
        {
            var ids = bookIds.Distinct().ToArray();
            if (ids.Length == 0) return new Dictionary<Guid, (int Total, int Available)>();
            var counts = await _context.BookCopies.AsNoTracking()
                .Where(copy => ids.Contains(copy.BookId) && copy.DeletedAt == null)
                .GroupBy(copy => copy.BookId)
                .Select(group => new
                {
                    BookId = group.Key,
                    Total = group.Count(),
                    Available = group.Count(copy => copy.Status == "Available")
                }).ToListAsync();
            return counts.ToDictionary(item => item.BookId, item => (item.Total, item.Available));
        }

        private static void Apply(
            Book book,
            BookCreateDto dto)
        {
            book.ISBN = dto.ISBN.Trim();
            book.Title = dto.Title.Trim();
            book.Description = dto.Description?.Trim();
            book.PublicationYear = dto.PublicationYear;
            book.Language = dto.Language?.Trim();
            book.PageCount = dto.PageCount;
            book.CategoryId = dto.CategoryId;
            book.PublisherId = dto.PublisherId;
            book.CoverImageUrl = dto.CoverImageUrl?.Trim();
            book.Status = dto.Status.Trim();
        }

        private static void Apply(
            Book book,
            BookUpdateDto dto)
        {
            Apply(
                book,
                new BookCreateDto
                {
                    ISBN = dto.ISBN,
                    Title = dto.Title,
                    Description = dto.Description,
                    PublicationYear = dto.PublicationYear,
                    Language = dto.Language,
                    PageCount = dto.PageCount,
                    CategoryId = dto.CategoryId,
                    PublisherId = dto.PublisherId,
                    CoverImageUrl = dto.CoverImageUrl,
                    Status = dto.Status
                });
        }

        private static BookResponseDto MapToResponseDto(Book b, (int Total, int Available) copyCounts)
        {
            return new BookResponseDto
            {
                Id = b.Id,
                ISBN = b.ISBN,
                Title = b.Title,
                Description = b.Description,
                PublicationYear = b.PublicationYear,
                Language = b.Language,
                PageCount = b.PageCount,
                CategoryId = b.CategoryId,
                CategoryName = b.Category?.Name,
                PublisherId = b.PublisherId,
                PublisherName = b.Publisher?.Name,
                Authors = b.BookAuthors
                    .Where(link => link.Author is not null && link.Author.DeletedAt == null)
                    .Select(link => new BookAuthorSummaryDto { Id = link.AuthorId, Name = link.Author!.Name })
                    .OrderBy(author => author.Name)
                    .ToList(),
                CoverImageUrl = b.CoverImageUrl,
                Status = b.Status,
                TotalCopies = copyCounts.Total,
                AvailableCopies = copyCounts.Available,
                CreatedAt = b.CreatedAt,
                UpdatedAt = b.UpdatedAt
            };
        }
    }
}

