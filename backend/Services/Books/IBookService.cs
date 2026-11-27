using LibraryManagementSystem_BE.DTOs.Books;

namespace LibraryManagementSystem_BE.Services
{
    public interface IBookService
    {
        Task<(IEnumerable<BookResponseDto> Items, int Total)> GetAllAsync(
            string? keyword = null,
            Guid? categoryId = null,
            Guid? publisherId = null,
            Guid? authorId = null,
            string? sortBy = null,
            string? sortDirection = null,
            int page = 1,
            int pageSize = 20);
        Task<BookResponseDto?> GetByIdAsync(Guid id);
        Task<BookResponseDto> CreateAsync(BookCreateDto dto);
        Task<BookResponseDto> UpdateAsync(Guid id, BookUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
