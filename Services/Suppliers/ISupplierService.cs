using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Suppliers;

namespace LibraryManagementSystem_BE.Services
{
    public interface ISupplierService
    {
        Task<List<SupplierResponseDto>> GetAllAsync();
        Task<SupplierResponseDto> GetByIdAsync(Guid id);
        Task<SupplierResponseDto> CreateAsync(SupplierCreateDto dto);
        Task<SupplierResponseDto> UpdateAsync(Guid id, SupplierUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
