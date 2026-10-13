using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories.Roles
{
    public class RoleRepository : IRoleRepository
    {
        private readonly ApplicationDbContext _context;

        public RoleRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<IReadOnlyList<Role>> GetAllAsync()
        {
            return await _context.Roles
                .Where(role => role.DeletedAt == null)
                .OrderBy(role => role.Name)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<Role?> GetByIdAsync(Guid id)
        {
            return await _context.Roles
                .FirstOrDefaultAsync(role => role.Id == id && role.DeletedAt == null);
        }

        public Task<bool> NameExistsAsync(string name)
        {
            return _context.Roles.AnyAsync(role => role.Name == name);
        }

        public Task<bool> HasUsersAsync(Guid id)
        {
            return _context.Users.AnyAsync(user => user.RoleId == id);
        }

        public async Task AddAsync(Role role)
        {
            await _context.Roles.AddAsync(role);
        }

        public Task SaveChangesAsync()
        {
            return _context.SaveChangesAsync();
        }
    }
}