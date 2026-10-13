using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface ISupplierRepository
    {
        Task<List<Supplier>> GetAllAsync();
        Task<Supplier?> GetByIdAsync(Guid id);
        Task AddAsync(Supplier supplier);
        Task UpdateAsync(Supplier supplier);
        Task SoftDeleteAsync(Supplier supplier);
        Task<bool> ExistsByNameAsync(string name);
    }
}
