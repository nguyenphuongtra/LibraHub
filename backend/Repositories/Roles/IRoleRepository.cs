using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories.Roles
{
    public interface IRoleRepository
    {
        Task<IReadOnlyList<Role>> GetAllAsync();
        Task<Role?> GetByIdAsync(Guid id);
        Task<bool> NameExistsAsync(string name);
        Task<bool> HasUsersAsync(Guid id);
        Task AddAsync(Role role);
        Task SaveChangesAsync();
    }
}