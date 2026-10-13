using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface ILocationRepository
    {
        Task<List<Location>> GetAllAsync();
        Task<Location?> GetByIdAsync(Guid id);
        Task AddAsync(Location location);
        Task UpdateAsync(Location location);
        Task SoftDeleteAsync(Location location);
        Task<bool> ExistsByCodeAsync(string code);
    }
}
