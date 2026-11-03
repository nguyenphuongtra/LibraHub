using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IBorrowingRepository
    {
        Task<(IEnumerable<Borrowing> Items, int Total)> GetAllAsync(Guid? userId = null, int page = 1, int pageSize = 20);
        Task<Borrowing?> GetByIdAsync(Guid id);
        Task AddAsync(Borrowing borrowing);
        Task UpdateAsync(Borrowing borrowing);
        Task SaveChangesAsync();
    }
}
