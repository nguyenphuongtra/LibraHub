using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.ImportDetails;

namespace LibraryManagementSystem_BE.Services
{
    public interface IImportDetailService
    {
        Task<List<ImportDetailResponseDto>> GetAllAsync(Guid? importReceiptId = null);
        Task<ImportDetailResponseDto> GetByIdAsync(Guid id);
        Task<ImportDetailResponseDto> CreateAsync(ImportDetailCreateDto dto);
        Task<ImportDetailResponseDto> UpdateAsync(Guid id, ImportDetailUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
