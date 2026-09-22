using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IAuthorRepository
    {
        Task<IEnumerable<Author>> GetAllAsync(string? keyword = null, string? nationality = null);
        Task<Author?> GetByIdAsync(Guid id);
        Task<Author?> GetByNameAsync(string name);
        Task AddAsync(Author author);
        Task UpdateAsync(Author author);
        Task SaveChangesAsync();
    }
}
