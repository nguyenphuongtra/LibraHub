using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories
{
    public class BookRepository : IBookRepository
    {
        private readonly ApplicationDbContext _context;

        public BookRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<Book> Items, int Total)> GetAllAsync(
            string? keyword = null,
            Guid? categoryId = null,
            Guid? publisherId = null,
            Guid? authorId = null,
            string? sortBy = null,
            string? sortDirection = null,
            int page = 1,
            int pageSize = 20)
        {
            var query = _context.Books
                .Where(b => b.DeletedAt == null);

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                query = query.Where(b =>
                    b.Title.Contains(keyword) ||
                    b.ISBN.Contains(keyword) ||
                    b.BookAuthors.Any(ba => ba.Author != null && ba.Author.DeletedAt == null && ba.Author.Name.Contains(keyword)));
            }

            if (categoryId.HasValue)
            {
                query = query.Where(b => b.CategoryId == categoryId.Value);
            }

            if (publisherId.HasValue)
            {
                query = query.Where(b => b.PublisherId == publisherId.Value);
            }

            if (authorId.HasValue)
            {
                query = query.Where(b => b.BookAuthors.Any(ba =>
                    ba.AuthorId == authorId.Value && ba.Author != null && ba.Author.DeletedAt == null));
            }

            var total = await query.CountAsync();
            var orderedQuery = (sortBy?.Trim().ToLowerInvariant(), sortDirection?.Trim().ToLowerInvariant()) switch
            {
                ("year", "desc") => query.OrderByDescending(b => b.PublicationYear).ThenBy(b => b.Id),
                ("year", _) => query.OrderBy(b => b.PublicationYear).ThenBy(b => b.Id),
                ("isbn", "desc") => query.OrderByDescending(b => b.ISBN).ThenBy(b => b.Id),
                ("isbn", _) => query.OrderBy(b => b.ISBN).ThenBy(b => b.Id),
                (_, "desc") => query.OrderByDescending(b => b.Title).ThenBy(b => b.Id),
                _ => query.OrderBy(b => b.Title).ThenBy(b => b.Id)
            };

            var items = await orderedQuery
                .Include(b => b.Category)
                .Include(b => b.Publisher)
                .Include(b => b.BookAuthors).ThenInclude(ba => ba.Author)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .AsNoTracking()
                .ToListAsync();

            return (items, total);
        }

        public Task<Book?> GetByIdAsync(Guid id)
        {
            return _context.Books
                .Include(b => b.Category)
                .Include(b => b.Publisher)
                .Include(b => b.BookAuthors).ThenInclude(ba => ba.Author)
                .FirstOrDefaultAsync(b =>
                    b.Id == id &&
                    b.DeletedAt == null);
        }

        public Task<Book?> GetByIsbnAsync(string isbn)
        {
            return _context.Books
                .FirstOrDefaultAsync(b =>
                    b.ISBN == isbn);
        }

        public async Task AddAsync(Book book)
        {
            await _context.Books.AddAsync(book);
        }

        public Task UpdateAsync(Book book)
        {
            _context.Books.Update(book);
            return Task.CompletedTask;
        }

        public Task SaveChangesAsync()
        {
            return _context.SaveChangesAsync();
        }
    }
}
