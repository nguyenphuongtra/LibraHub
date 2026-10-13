using LibraryManagementSystem_BE.DTOs.BookAuthors;

namespace LibraryManagementSystem_BE.Services
{
    public interface IBookAuthorService
    {
        Task<IEnumerable<BookAuthorResponseDto>> GetAllAsync(Guid? bookId = null, Guid? authorId = null);
        Task<BookAuthorResponseDto> CreateAsync(BookAuthorCreateDto dto);
        Task DeleteAsync(Guid bookId, Guid authorId);
    }
}
