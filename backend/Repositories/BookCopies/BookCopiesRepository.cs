using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories
{
    public class BookCopiesRepository : IBookCopiesRepository
    {
        private readonly ApplicationDbContext _context;

        public BookCopiesRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<BookCopies> Items, int Total)> GetAllAsync(
            Guid? bookId = null,
            string? keyword = null,
            string? status = null,
            Guid? locationId = null,
            int page = 1,
            int pageSize = 20)
        {
            var query = _context.BookCopies.Where(b => b.DeletedAt == null);
            if (!string.IsNullOrWhiteSpace(keyword))
                query = query.Where(b => b.CopyCode != null && b.CopyCode.Contains(keyword.Trim()));
            if (bookId.HasValue)
            {
                query = query.Where(b => b.BookId == bookId.Value);
            }
            if (!string.IsNullOrWhiteSpace(status)) query = query.Where(b => b.Status == status.Trim());
            if (locationId.HasValue) query = query.Where(b => b.LocationId == locationId.Value);
            var total = await query.CountAsync();
            var items = await query.Include(b => b.Book).Include(b => b.Location)
                .OrderBy(b => b.CopyCode).ThenBy(b => b.Id)
                .Skip((page - 1) * pageSize).Take(pageSize).AsNoTracking().ToListAsync();
            return (items, total);
        }

        public async Task<BookCopies?> GetByIdAsync(Guid id)
        {
            return await _context.BookCopies
                .Include(b => b.Book)
                .Include(b => b.Location)
                .FirstOrDefaultAsync(b => b.Id == id && b.DeletedAt == null);
        }

        public async Task AddAsync(BookCopies bookCopy)
        {
            await _context.BookCopies.AddAsync(bookCopy);
        }

        public async Task UpdateAsync(BookCopies bookCopy)
        {
            _context.BookCopies.Update(bookCopy);
        }

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}
