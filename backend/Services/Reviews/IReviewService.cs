using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reviews;

namespace LibraryManagementSystem_BE.Services
{
    public interface IReviewService
    {
        Task<IEnumerable<ReviewResponseDto>> GetAllAsync(Guid? userId = null, Guid? bookId = null);
        Task<ReviewResponseDto?> GetByIdAsync(Guid id);
        Task<ReviewResponseDto> CreateAsync(ReviewCreateDto dto);
        Task<ReviewResponseDto> UpdateAsync(Guid id, ReviewUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}