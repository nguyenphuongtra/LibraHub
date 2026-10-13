using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IPublisherRepository
    {
        Task<IEnumerable<Publisher>> GetAllAsync(string? keyword = null);
        Task<Publisher?> GetByIdAsync(Guid id);
        Task<Publisher?> GetByNameAsync(string name);
        Task AddAsync(Publisher publisher);
        Task UpdateAsync(Publisher publisher);
        Task SaveChangesAsync();
    }
}
