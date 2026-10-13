using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories
{
    public class BookAuthorRepository : IBookAuthorRepository
    {
        private readonly ApplicationDbContext _context;

        public BookAuthorRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<BookAuthor>> GetAllAsync(
            Guid? bookId = null,
            Guid? authorId = null)
        {
            var query = _context.BookAuthors
                .Where(ba =>
                    ba.Book!.DeletedAt == null &&
                    ba.Author!.DeletedAt == null);

            if (bookId.HasValue)
            {
                query = query.Where(ba => ba.BookId == bookId.Value);
            }

            if (authorId.HasValue)
            {
                query = query.Where(ba => ba.AuthorId == authorId.Value);
            }

            return await query
                .Include(ba => ba.Book)
                .Include(ba => ba.Author)
                .OrderBy(ba => ba.Book!.Title)
                .ThenBy(ba => ba.Author!.Name)
                .AsNoTracking()
                .ToListAsync();
        }

        public Task<BookAuthor?> GetAsync(
            Guid bookId,
            Guid authorId)
        {
            return _context.BookAuthors
                .FirstOrDefaultAsync(ba =>
                    ba.BookId == bookId &&
                    ba.AuthorId == authorId);
        }

        public async Task AddAsync(BookAuthor bookAuthor)
        {
            await _context.BookAuthors.AddAsync(bookAuthor);
        }

        public void Remove(BookAuthor bookAuthor)
        {
            _context.BookAuthors.Remove(bookAuthor);
        }

        public Task SaveChangesAsync()
        {
            return _context.SaveChangesAsync();
        }
    }
}
