using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public class ImportDetailRepository : IImportDetailRepository
    {
        private readonly ApplicationDbContext _context;

        public ImportDetailRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<ImportDetail>> GetAllAsync(Guid? importReceiptId = null)
        {
            var query = _context.ImportDetails
                .Include(d => d.ImportReceipt)
                .Include(d => d.Book)
                .Where(d => d.DeletedAt == null);

            if (importReceiptId.HasValue)
            {
                query = query.Where(d => d.ImportReceiptId == importReceiptId.Value);
            }

            return await query
                .OrderBy(d => d.CreatedAt)
                .ToListAsync();
        }

        public async Task<ImportDetail?> GetByIdAsync(Guid id)
            => await _context.ImportDetails
                .Include(d => d.ImportReceipt)
                .Include(d => d.Book)
                .FirstOrDefaultAsync(d => d.Id == id && d.DeletedAt == null);

        public async Task AddAsync(ImportDetail importDetail)
        {
            _context.ImportDetails.Add(importDetail);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(ImportDetail importDetail)
        {
            importDetail.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task SoftDeleteAsync(ImportDetail importDetail)
        {
            importDetail.DeletedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }
    }
}
