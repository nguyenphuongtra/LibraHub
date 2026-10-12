using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.BookCopies;

namespace LibraryManagementSystem_BE.Services
{
    public interface IBookCopiesService
    {
        Task<IEnumerable<BookCopyResponseDto>> GetAllAsync(Guid? bookId = null);
        Task<BookCopyResponseDto?> GetByIdAsync(Guid id);
        Task<BookCopyResponseDto> CreateAsync(BookCopyCreateDto dto);
        Task<BookCopyResponseDto> UpdateAsync(Guid id, BookCopyUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
