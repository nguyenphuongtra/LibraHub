using LibraryManagementSystem_BE.DTOs.Categories;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class CategoryService : ICategoryService
    {
        private readonly ICategoryRepository _categoryRepository;

        public CategoryService(ICategoryRepository categoryRepository)
        {
            _categoryRepository = categoryRepository;
        }

        public async Task<IEnumerable<CategoryResponseDto>> GetAllAsync()
        {
            var categories = await _categoryRepository.GetAllAsync();
            return categories.Select(c => MapToResponseDto(c));
        }

        public async Task<CategoryResponseDto?> GetByIdAsync(Guid id)
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            return category == null ? null : MapToResponseDto(category);
        }

        public async Task<CategoryResponseDto> CreateAsync(CategoryCreateDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Category name is required.");

            var existing = await _categoryRepository.GetByNameAsync(dto.Name.Trim());
            if (existing != null)
                throw new InvalidOperationException("Category name already exists.");

            Category? parent = null;
            if (dto.ParentId.HasValue)
            {
                parent = await _categoryRepository.GetByIdAsync(dto.ParentId.Value);
                if (parent == null)
                    throw new ArgumentException("Parent category not found.");
            }

            var category = new Category
            {
                Id = Guid.NewGuid(),
                Name = dto.Name.Trim(),
                ParentId = parent?.Id,
                Description = dto.Description?.Trim()
            };

            await _categoryRepository.AddAsync(category);
            await _categoryRepository.SaveChangesAsync();

            return MapToResponseDto(category, parent);
        }

        public async Task<CategoryResponseDto> UpdateAsync(Guid id, CategoryUpdateDto dto)
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            if (category == null)
                throw new KeyNotFoundException("Category not found.");

            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Category name is required.");

            var existing = await _categoryRepository.GetByNameAsync(dto.Name.Trim());
            if (existing != null && existing.Id != id)
                throw new InvalidOperationException("Category name already exists.");

            Category? parent = null;
            if (dto.ParentId.HasValue)
            {
                if (dto.ParentId.Value == id)
                    throw new ArgumentException("A category cannot be its own parent.");

                parent = await _categoryRepository.GetByIdAsync(dto.ParentId.Value);
                if (parent == null)
                    throw new ArgumentException("Parent category not found.");
            }

            category.Name = dto.Name.Trim();
            category.ParentId = parent?.Id;
            category.Description = dto.Description?.Trim();

            await _categoryRepository.UpdateAsync(category);
            await _categoryRepository.SaveChangesAsync();

            return MapToResponseDto(category, parent);
        }

        public async Task DeleteAsync(Guid id)
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            if (category == null)
                throw new KeyNotFoundException("Category not found.");

            // Quy tắc CAT-01: không xóa thể loại đang có thể loại con
            var hasChildren = await _categoryRepository.HasChildrenAsync(id);
            if (hasChildren)
                throw new InvalidOperationException("Cannot delete a category that has sub-categories.");

            // TODO: khi module Books được code, kiểm tra thêm "không xóa thể loại đang có sách"
            // (theo tiêu chí nghiệm thu CAT-01: xóa thể loại đang có sách phải trả 409)

            // Xóa mềm theo BR-17, không xóa cứng khỏi CSDL
            category.DeletedAt = DateTime.UtcNow;
            await _categoryRepository.UpdateAsync(category);
            await _categoryRepository.SaveChangesAsync();
        }

        private static CategoryResponseDto MapToResponseDto(Category category, Category? parent = null)
        {
            return new CategoryResponseDto
            {
                Id = category.Id,
                Name = category.Name,
                ParentId = category.ParentId,
                ParentName = (parent ?? category.Parent)?.Name,
                Description = category.Description
            };
        }
    }
}
