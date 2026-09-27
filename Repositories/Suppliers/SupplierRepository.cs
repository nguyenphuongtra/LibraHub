using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public class SupplierRepository : ISupplierRepository
    {
        private readonly ApplicationDbContext _context;

        public SupplierRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Supplier>> GetAllAsync()
            => await _context.Suppliers
                .Where(s => s.DeletedAt == null)
                .OrderBy(s => s.Name)
                .ToListAsync();

        public async Task<Supplier?> GetByIdAsync(Guid id)
            => await _context.Suppliers
                .FirstOrDefaultAsync(s => s.Id == id && s.DeletedAt == null);

        public async Task AddAsync(Supplier supplier)
        {
            _context.Suppliers.Add(supplier);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(Supplier supplier)
        {
            supplier.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task SoftDeleteAsync(Supplier supplier)
        {
            supplier.DeletedAt = DateTime.UtcNow;
            supplier.Status = false;
            await _context.SaveChangesAsync();
        }

        public async Task<bool> ExistsByNameAsync(string name)
            => await _context.Suppliers
                .AnyAsync(s => s.Name == name && s.DeletedAt == null);
    }
}
