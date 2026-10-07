using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories.Auth.Interfaces
{
    public interface IUserRepository
    {
        Task<User?> GetByEmailAsync(string email);
        Task<User?> GetByIdAsync(Guid id);
        Task<Role?> GetRoleByNameAsync(string name);
        Task AddAsync(User user);
        Task SaveChangesAsync();
    }
}