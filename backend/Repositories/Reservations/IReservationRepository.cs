using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IReservationRepository
    {
        Task<IEnumerable<Reservation>> GetAllAsync(Guid? userId = null, Guid? bookId = null);
        Task<Reservation?> GetByIdAsync(Guid id);
        Task<int> GetMaxQueuePositionAsync(Guid bookId);
        Task AddAsync(Reservation reservation);
        Task UpdateAsync(Reservation reservation);
        Task SaveChangesAsync();
    }
}
