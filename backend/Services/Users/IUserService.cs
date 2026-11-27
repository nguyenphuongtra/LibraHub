using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.DTOs.Users;

namespace LibraryManagementSystem_BE.Services
{
    public interface IUserService
    {
        // Task<(IEnumerable<UserResponseDto> Items, int Total)> GetAllAsync(int page = 1, int pageSize = 20);
        Task<PagedResult<UserResponseDto>> GetAllAsync(UserQueryParameters queryParams);
        Task<UserResponseDto?> GetByIdAsync(Guid id);
        Task<UserResponseDto> CreateAsync(AdminUserCreateDto dto);
        Task<UserResponseDto> UpdateAsync(Guid id, UserUpdateDto dto);
        Task<UserResponseDto> ChangePasswordAsync(Guid id, UserChangePasswordDto dto);
        Task DeleteAsync(Guid id);
    }
}
