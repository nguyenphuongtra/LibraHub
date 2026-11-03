using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reviews;

namespace LibraryManagementSystem_BE.Services
{
    public interface IReviewService
    {
        Task<(IEnumerable<ReviewResponseDto> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20);
        Task<ReviewResponseDto?> GetByIdAsync(Guid id);
        Task<ReviewResponseDto> CreateAsync(ReviewCreateDto dto);
        Task<ReviewResponseDto> UpdateAsync(Guid id, ReviewUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}