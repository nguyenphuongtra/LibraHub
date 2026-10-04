using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Locations;

namespace LibraryManagementSystem_BE.Services
{
    public interface ILocationService
    {
        Task<List<LocationResponseDto>> GetAllAsync();
        Task<LocationResponseDto> GetByIdAsync(Guid id);
        Task<LocationResponseDto> CreateAsync(LocationCreateDto dto);
        Task<LocationResponseDto> UpdateAsync(Guid id, LocationUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
