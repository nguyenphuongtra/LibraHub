using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Publishers;

namespace LibraryManagementSystem_BE.Services
{
    public interface IPublisherService
    {
        Task<IEnumerable<PublisherResponseDto>> GetAllAsync(string? keyword = null);
        Task<PublisherResponseDto?> GetByIdAsync(Guid id);
        Task<PublisherResponseDto> CreateAsync(PublisherCreateDto dto);
        Task<PublisherResponseDto> UpdateAsync(Guid id, PublisherUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
