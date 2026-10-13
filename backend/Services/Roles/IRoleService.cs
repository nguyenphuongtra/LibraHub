using LibraryManagementSystem_BE.DTOs.Roles;

namespace LibraryManagementSystem_BE.Services.Roles
{
    public interface IRoleService
    {
        Task<IReadOnlyList<RoleResponseDto>> GetAllAsync();
        Task<RoleResponseDto?> GetByIdAsync(Guid id);
        Task<RoleResponseDto> CreateAsync(RoleCreateDto dto);
        Task<RoleResponseDto> UpdateAsync(Guid id, RoleUpdateDto dto);
        Task DeleteAsync(Guid id);
        Task<RoleResponseDto> AssignUserRoleAsync(Guid userId, Guid roleId);
    }
}