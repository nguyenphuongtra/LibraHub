using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface ICategoryRepository
    {
        // Chỉ trả về thể loại chưa bị xóa mềm (DeletedAt == null)
        Task<IEnumerable<Category>> GetAllAsync();
        Task<Category?> GetByIdAsync(Guid id);
        Task<Category?> GetByNameAsync(string name);
        Task<bool> HasChildrenAsync(Guid id);
        Task AddAsync(Category category);
        Task UpdateAsync(Category category);
        Task SaveChangesAsync();
    }
}
