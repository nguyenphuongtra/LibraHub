using LibraryManagementSystem_BE.DTOs.Books;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class BookService : IBookService
    {
        private readonly IBookRepository _bookRepository;
        private readonly ICategoryRepository _categoryRepository;
        private readonly IPublisherRepository _publisherRepository;

        public BookService(
            IBookRepository bookRepository,
            ICategoryRepository categoryRepository,
            IPublisherRepository publisherRepository)
        {
            _bookRepository = bookRepository;
            _categoryRepository = categoryRepository;
            _publisherRepository = publisherRepository;
        }

        public async Task<(IEnumerable<BookResponseDto> Items, int Total)> GetAllAsync(
            string? keyword = null,
            Guid? categoryId = null,
            Guid? publisherId = null,
            int page = 1,
            int pageSize = 20)
        {
            var (books, total) = await _bookRepository.GetAllAsync(
                keyword,
                categoryId,
                publisherId,
                page,
                pageSize);

            return (books.Select(MapToResponseDto), total);
        }

        public async Task<BookResponseDto?> GetByIdAsync(Guid id)
        {
            var book = await _bookRepository.GetByIdAsync(id);

            return book is null
                ? null
                : MapToResponseDto(book);
        }

        public async Task<BookResponseDto> CreateAsync(BookCreateDto dto)
        {
            await ValidateAsync(
                dto.ISBN,
                dto.Title,
                dto.PublicationYear,
                dto.PageCount,
                dto.CategoryId,
                dto.PublisherId,
                dto.Status);

            if (await _bookRepository.GetByIsbnAsync(dto.ISBN.Trim()) is not null)
            {
                throw new InvalidOperationException(
                    $"Book with ISBN '{dto.ISBN}' already exists.");
            }

            var book = new Book
            {
                Id = Guid.NewGuid(),
                CreatedAt = DateTime.UtcNow
            };

            Apply(book, dto);

            await _bookRepository.AddAsync(book);
            await _bookRepository.SaveChangesAsync();

            return (await GetByIdAsync(book.Id))!;
        }

        public async Task<BookResponseDto> UpdateAsync(
            Guid id,
            BookUpdateDto dto)
        {
            var book = await _bookRepository.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("Book not found.");

            await ValidateAsync(
                dto.ISBN,
                dto.Title,
                dto.PublicationYear,
                dto.PageCount,
                dto.CategoryId,
                dto.PublisherId,
                dto.Status);

            var duplicate = await _bookRepository.GetByIsbnAsync(dto.ISBN.Trim());

            if (duplicate is not null && duplicate.Id != id)
            {
                throw new InvalidOperationException(
                    $"Book with ISBN '{dto.ISBN}' already exists.");
            }

            Apply(book, dto);

            book.UpdatedAt = DateTime.UtcNow;

            await _bookRepository.UpdateAsync(book);
            await _bookRepository.SaveChangesAsync();

            book.Category = await _categoryRepository.GetByIdAsync(book.CategoryId);
            book.Publisher = await _publisherRepository.GetByIdAsync(book.PublisherId);

            return MapToResponseDto(book);
        }

        public async Task DeleteAsync(Guid id)
        {
            var book = await _bookRepository.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("Book not found.");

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
            Guid publisherId,
            string status)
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

            if (await _publisherRepository.GetByIdAsync(publisherId) is null)
            {
                throw new ArgumentException(
                    "Publisher not found.");
            }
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

        private static BookResponseDto MapToResponseDto(Book b)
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
                CoverImageUrl = b.CoverImageUrl,
                Status = b.Status,
                CreatedAt = b.CreatedAt,
                UpdatedAt = b.UpdatedAt
            };
        }
    }
}

