using LibraryManagementSystem_BE.DTOs.Roles;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Repositories.Roles;

namespace LibraryManagementSystem_BE.Services.Roles
{
    public class RoleService : IRoleService
    {
        private static readonly HashSet<string> SystemRoleNames = new(StringComparer.OrdinalIgnoreCase)
        {
            "Admin",
            "Librarian",
            "Member"
        };

        private readonly IRoleRepository _roleRepository;
        private readonly IUserRepository _userRepository;

        public RoleService(IRoleRepository roleRepository, IUserRepository userRepository)
        {
            _roleRepository = roleRepository;
            _userRepository = userRepository;
        }

        public async Task<IReadOnlyList<RoleResponseDto>> GetAllAsync()
        {
            var roles = await _roleRepository.GetAllAsync();
            return roles.Select(MapToResponse).ToList();
        }

        public async Task<RoleResponseDto?> GetByIdAsync(Guid id)
        {
            var role = await _roleRepository.GetByIdAsync(id);
            return role == null ? null : MapToResponse(role);
        }

        public async Task<RoleResponseDto> CreateAsync(RoleCreateDto dto)
        {
            var name = NormalizeName(dto.Name);
            if (SystemRoleNames.Contains(name))
                throw new InvalidOperationException("System roles cannot be recreated.");
            if (await _roleRepository.NameExistsAsync(name))
                throw new InvalidOperationException("Role name already exists.");

            var role = new Role
            {
                Id = Guid.NewGuid(),
                Name = name,
                Description = NormalizeDescription(dto.Description),
                CreatedAt = DateTime.UtcNow
            };

            await _roleRepository.AddAsync(role);
            await _roleRepository.SaveChangesAsync();
            return MapToResponse(role);
        }

        public async Task<RoleResponseDto> UpdateAsync(Guid id, RoleUpdateDto dto)
        {
            var role = await GetRoleOrThrowAsync(id);
            if (SystemRoleNames.Contains(role.Name))
                throw new InvalidOperationException("System roles cannot be changed.");

            var name = NormalizeName(dto.Name);
            if (!string.Equals(name, role.Name, StringComparison.OrdinalIgnoreCase) &&
                await _roleRepository.NameExistsAsync(name))
                throw new InvalidOperationException("Role name already exists.");

            role.Name = name;
            role.Description = NormalizeDescription(dto.Description);
            role.UpdatedAt = DateTime.UtcNow;
            await _roleRepository.SaveChangesAsync();
            return MapToResponse(role);
        }

        public async Task DeleteAsync(Guid id)
        {
            var role = await GetRoleOrThrowAsync(id);
            if (SystemRoleNames.Contains(role.Name))
                throw new InvalidOperationException("System roles cannot be deleted.");
            if (await _roleRepository.HasUsersAsync(id))
                throw new InvalidOperationException("A role assigned to users cannot be deleted.");

            role.DeletedAt = DateTime.UtcNow;
            role.UpdatedAt = role.DeletedAt;
            await _roleRepository.SaveChangesAsync();
        }

        public async Task<RoleResponseDto> AssignUserRoleAsync(Guid userId, Guid roleId)
        {
            var role = await GetRoleOrThrowAsync(roleId);
            var user = await _userRepository.GetByIdAsync(userId);
            if (user == null || user.DeletedAt != null)
                throw new KeyNotFoundException("User not found.");

            user.RoleId = role.Id;
            user.Role = role;
            user.UpdatedAt = DateTime.UtcNow;
            await _userRepository.UpdateAsync(user);
            await _userRepository.SaveChangesAsync();
            return MapToResponse(role);
        }

        private async Task<Role> GetRoleOrThrowAsync(Guid id)
        {
            return await _roleRepository.GetByIdAsync(id)
                ?? throw new KeyNotFoundException("Role not found.");
        }

        private static string NormalizeName(string name)
        {
            var normalizedName = name?.Trim();
            if (string.IsNullOrWhiteSpace(normalizedName))
                throw new ArgumentException("Role name is required.");
            return normalizedName;
        }

        private static string? NormalizeDescription(string? description)
        {
            return string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        }

        private static RoleResponseDto MapToResponse(Role role)
        {
            return new RoleResponseDto
            {
                Id = role.Id,
                Name = role.Name,
                Description = role.Description,
                CreatedAt = role.CreatedAt,
                UpdatedAt = role.UpdatedAt
            };
        }
    }
}