using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface IImportReceiptRepository
    {
        Task<List<ImportReceipt>> GetAllAsync();
        Task<ImportReceipt?> GetByIdAsync(Guid id);
        Task AddAsync(ImportReceipt importReceipt);
        Task UpdateAsync(ImportReceipt importReceipt);
        Task SoftDeleteAsync(ImportReceipt importReceipt);
        Task<bool> ExistsByReceiptCodeAsync(string receiptCode);
    }
}
