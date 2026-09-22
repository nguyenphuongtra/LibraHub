using LibraryManagementSystem_BE.DTOs.Categories;

namespace LibraryManagementSystem_BE.Services
{
    public interface ICategoryService
    {
        Task<IEnumerable<CategoryResponseDto>> GetAllAsync();
        Task<CategoryResponseDto?> GetByIdAsync(Guid id);
        Task<CategoryResponseDto> CreateAsync(CategoryCreateDto dto);
        Task<CategoryResponseDto> UpdateAsync(Guid id, CategoryUpdateDto dto);
        Task DeleteAsync(Guid id);
    }
}
