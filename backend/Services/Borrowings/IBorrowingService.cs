using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Borrowings;

namespace LibraryManagementSystem_BE.Services
{
    public interface IBorrowingService
    {
        Task<(IEnumerable<BorrowingResponseDto> Items, int Total)> GetAllAsync(Guid? userId = null, int page = 1, int pageSize = 20);
        Task<BorrowingResponseDto?> GetByIdAsync(Guid id);
        Task<BorrowingResponseDto> CreateAsync(BorrowingCreateDto dto);
        Task<BorrowingResponseDto> UpdateAsync(Guid id, BorrowingUpdateDto dto);
        Task<BorrowingResponseDto> ReturnAsync(Guid id, Guid bookCopyId, Guid librarianId, BorrowingReturnDto dto);
        Task<BorrowingResponseDto> RequestRenewalAsync(Guid id, Guid requesterId, bool isMember, BorrowingRenewRequestDto? dto);
        Task DeleteAsync(Guid id);
    }
}
