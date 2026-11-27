using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories
{
    public class ReservationRepository : IReservationRepository
    {
        private readonly ApplicationDbContext _context;

        public ReservationRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<Reservation> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20)
        {
            var query = _context.Reservations
                .Include(r => r.Book)
                .Include(r => r.BookCopy)
                .Where(r => r.DeletedAt == null);

            if (userId.HasValue)
                query = query.Where(r => r.UserId == userId.Value);

            if (bookId.HasValue)
                query = query.Where(r => r.BookId == bookId.Value);

            var total = await query.CountAsync();
            var items = await query
                .OrderBy(r => r.BookId)
                .ThenBy(r => r.QueuePosition)
                .ThenBy(r => r.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .AsNoTracking()
                .ToListAsync();

            return (items, total);
        }

        public async Task<Reservation?> GetByIdAsync(Guid id)
        {
            return await _context.Reservations
                .Include(r => r.Book)
                .Include(r => r.BookCopy)
                .FirstOrDefaultAsync(r => r.Id == id && r.DeletedAt == null);
        }

        public async Task<int> GetMaxQueuePositionAsync(Guid bookId)
        {
            var max = await _context.Reservations
                .Where(r => r.BookId == bookId && r.DeletedAt == null && r.Status == "Waiting")
                .MaxAsync(r => (int?)r.QueuePosition);

            return max ?? 0;
        }

        public async Task AddAsync(Reservation reservation)
        {
            await _context.Reservations.AddAsync(reservation);
        }

        public async Task UpdateAsync(Reservation reservation)
        {
            _context.Reservations.Update(reservation);
        }

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}
