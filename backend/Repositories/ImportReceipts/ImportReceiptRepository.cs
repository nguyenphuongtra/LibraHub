using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public class ImportReceiptRepository : IImportReceiptRepository
    {
        private readonly ApplicationDbContext _context;

        public ImportReceiptRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<ImportReceipt>> GetAllAsync()
            => await _context.ImportReceipts
                .Include(r => r.Supplier)
                .Include(r => r.CreatedByUser)
                .Where(r => r.DeletedAt == null)
                .OrderByDescending(r => r.ImportDate)
                .ToListAsync();

        public async Task<ImportReceipt?> GetByIdAsync(Guid id)
            => await _context.ImportReceipts
                .Include(r => r.Supplier)
                .Include(r => r.CreatedByUser)
                .FirstOrDefaultAsync(r => r.Id == id && r.DeletedAt == null);

        public async Task AddAsync(ImportReceipt importReceipt)
        {
            _context.ImportReceipts.Add(importReceipt);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(ImportReceipt importReceipt)
        {
            importReceipt.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task SoftDeleteAsync(ImportReceipt importReceipt)
        {
            importReceipt.DeletedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task<bool> ExistsByReceiptCodeAsync(string receiptCode)
            => await _context.ImportReceipts
                .AnyAsync(r => r.ReceiptCode == receiptCode && r.DeletedAt == null);
    }
}
