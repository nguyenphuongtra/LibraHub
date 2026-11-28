using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.ImportReceipts;

namespace LibraryManagementSystem_BE.Services
{
    public interface IImportReceiptService
    {
        Task<List<ImportReceiptResponseDto>> GetAllAsync();
        Task<ImportReceiptResponseDto> GetByIdAsync(Guid id);
        Task<ImportReceiptResponseDto> CreateAsync(ImportReceiptCreateDto dto);
        Task<ImportReceiptResponseDto> UpdateAsync(Guid id, ImportReceiptUpdateDto dto);
        Task<ImportReceiptResponseDto> ConfirmAsync(Guid id);
        Task DeleteAsync(Guid id);
    }
}
