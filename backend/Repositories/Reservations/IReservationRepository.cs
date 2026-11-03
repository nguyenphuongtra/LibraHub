using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IReservationRepository
    {
        Task<(IEnumerable<Reservation> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20);
        Task<Reservation?> GetByIdAsync(Guid id);
        Task<int> GetMaxQueuePositionAsync(Guid bookId);
        Task AddAsync(Reservation reservation);
        Task UpdateAsync(Reservation reservation);
        Task SaveChangesAsync();
    }
}
