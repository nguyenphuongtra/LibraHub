using LibraryManagementSystem_BE.DTOs.BookAuthors;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class BookAuthorService : IBookAuthorService
    {
        private readonly IBookAuthorRepository _bookAuthorRepository;
        private readonly IBookRepository _bookRepository;
        private readonly IAuthorRepository _authorRepository;

        public BookAuthorService(
            IBookAuthorRepository bookAuthorRepository,
            IBookRepository bookRepository,
            IAuthorRepository authorRepository)
        {
            _bookAuthorRepository = bookAuthorRepository;
            _bookRepository = bookRepository;
            _authorRepository = authorRepository;
        }

        public async Task<IEnumerable<BookAuthorResponseDto>> GetAllAsync(
            Guid? bookId = null,
            Guid? authorId = null)
        {
            var bookAuthors = await _bookAuthorRepository.GetAllAsync(
                bookId,
                authorId);

            return bookAuthors.Select(MapToResponseDto);
        }

        public async Task<BookAuthorResponseDto> CreateAsync(
            BookAuthorCreateDto dto)
        {
            var book = await _bookRepository.GetByIdAsync(dto.BookId)
                ?? throw new ArgumentException("Book not found.");

            var author = await _authorRepository.GetByIdAsync(dto.AuthorId)
                ?? throw new ArgumentException("Author not found.");

            if (await _bookAuthorRepository.GetAsync(
                    dto.BookId,
                    dto.AuthorId) is not null)
            {
                throw new InvalidOperationException(
                    "This author is already linked to the book.");
            }

            var bookAuthor = new BookAuthor
            {
                BookId = dto.BookId,
                AuthorId = dto.AuthorId
            };

            await _bookAuthorRepository.AddAsync(bookAuthor);
            await _bookAuthorRepository.SaveChangesAsync();

            bookAuthor.Book = book;
            bookAuthor.Author = author;

            return MapToResponseDto(bookAuthor);
        }

        public async Task DeleteAsync(
            Guid bookId,
            Guid authorId)
        {
            var bookAuthor = await _bookAuthorRepository.GetAsync(
                bookId,
                authorId)
                ?? throw new KeyNotFoundException(
                    "Book-author link not found.");

            _bookAuthorRepository.Remove(bookAuthor);

            await _bookAuthorRepository.SaveChangesAsync();
        }

        private static BookAuthorResponseDto MapToResponseDto(
            BookAuthor ba)
        {
            return new BookAuthorResponseDto
            {
                BookId = ba.BookId,
                BookTitle = ba.Book?.Title ?? string.Empty,
                AuthorId = ba.AuthorId,
                AuthorName = ba.Author?.Name ?? string.Empty
            };
        }
    }
}
