using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Authors;

namespace LibraryManagementSystem_BE.Services
{
    public interface IAuthorService
    {
        Task<IEnumerable<AuthorResponseDto>> GetAllAsync(string? keyword = null, string? nationality = null);
        Task<AuthorResponseDto?> GetByIdAsync(Guid id);
        Task<AuthorResponseDto> CreateAsync(AuthorCreateDto dto);
        Task<AuthorResponseDto> UpdateAsync(Guid id, AuthorUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
