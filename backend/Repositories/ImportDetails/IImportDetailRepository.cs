using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IImportDetailRepository
    {
        Task<List<ImportDetail>> GetAllAsync(Guid? importReceiptId = null);
        Task<ImportDetail?> GetByIdAsync(Guid id);
        Task AddAsync(ImportDetail importDetail);
        Task UpdateAsync(ImportDetail importDetail);
        Task SoftDeleteAsync(ImportDetail importDetail);
    }
}
