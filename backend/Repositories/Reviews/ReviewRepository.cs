using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories
{
    public class ReviewRepository : IReviewRepository
    {
        private readonly ApplicationDbContext _context;

        public ReviewRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<Review> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20)
        {
            var query = _context.Reviews
                .Where(r => r.DeletedAt == null);

            if (userId.HasValue)
            {
                query = query.Where(r => r.UserId == userId.Value);
            }

            if (bookId.HasValue)
            {
                query = query.Where(r => r.BookId == bookId.Value);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(r => r.ReviewDate)
                .ThenBy(r => r.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .AsNoTracking()
                .ToListAsync();

            return (items, total);
        }

        public async Task<Review?> GetByIdAsync(Guid id)
        {
            return await _context.Reviews
                .FirstOrDefaultAsync(r => r.Id == id && r.DeletedAt == null);
        }

        public async Task<Review?> GetByUserAndBookAsync(Guid userId, Guid bookId)
        {
            return await _context.Reviews
                .FirstOrDefaultAsync(r => r.UserId == userId && r.BookId == bookId && r.DeletedAt == null);
        }

        public Task<bool> HasBorrowedBookAsync(Guid userId, Guid bookId)
        {
            return _context.BorrowingDetails.AnyAsync(d =>
                d.Borrowing.UserId == userId &&
                d.Borrowing.DeletedAt == null &&
                d.BookCopy.BookId == bookId);
        }

        public async Task AddAsync(Review review)
        {
            await _context.Reviews.AddAsync(review);
        }

        public async Task UpdateAsync(Review review)
        {
            _context.Reviews.Update(review);
        }

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}