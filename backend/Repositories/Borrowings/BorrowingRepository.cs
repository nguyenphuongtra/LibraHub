using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories
{
    public class BorrowingRepository : IBorrowingRepository
    {
        private readonly ApplicationDbContext _context;

        public BorrowingRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<Borrowing> Items, int Total)> GetAllAsync(Guid? userId = null, int page = 1, int pageSize = 20)
        {
            var query = _context.Borrowings.Include(b => b.User).Include(b => b.Details).ThenInclude(d => d.BookCopy).ThenInclude(copy => copy.Book)
                .Include(b => b.Details).ThenInclude(d => d.FineAssessments).Where(b => b.DeletedAt == null);
            if (userId.HasValue)
            {
                query = query.Where(b => b.UserId == userId.Value);
            }
            var total = await query.CountAsync();
            var items = await query.OrderByDescending(b => b.BorrowDate).ThenBy(b => b.Id)
                .Skip((page - 1) * pageSize).Take(pageSize).AsNoTracking().ToListAsync();
            return (items, total);
        }

        public async Task<Borrowing?> GetByIdAsync(Guid id)
        {
            return await _context.Borrowings.Include(b => b.User).Include(b => b.Details).ThenInclude(d => d.BookCopy).ThenInclude(copy => copy.Book)
                .Include(b => b.Details).ThenInclude(d => d.FineAssessments)
                .FirstOrDefaultAsync(b => b.Id == id && b.DeletedAt == null);
        }

        public async Task AddAsync(Borrowing borrowing)
        {
            await _context.Borrowings.AddAsync(borrowing);
        }

        public async Task UpdateAsync(Borrowing borrowing)
        {
            _context.Borrowings.Update(borrowing);
        }

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}
