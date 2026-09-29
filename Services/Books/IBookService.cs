using LibraryManagementSystem_BE.DTOs.Books;

namespace LibraryManagementSystem_BE.Services
{
    public interface IBookService
    {
        Task<IEnumerable<BookResponseDto>> GetAllAsync(string? keyword = null, Guid? categoryId = null, Guid? publisherId = null);
        Task<BookResponseDto?> GetByIdAsync(Guid id);
        Task<BookResponseDto> CreateAsync(BookCreateDto dto);
        Task<BookResponseDto> UpdateAsync(Guid id, BookUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
