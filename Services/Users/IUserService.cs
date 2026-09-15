using LibraryManagementSystem_BE.DTOs.Users;

namespace LibraryManagementSystem_BE.Services
{
    public interface IUserService
    {
        Task<IEnumerable<UserResponseDto>> GetAllAsync();
        Task<UserResponseDto?> GetByIdAsync(Guid id);
        Task<UserResponseDto> RegisterAsync(UserRegisterDto dto);
        Task<UserResponseDto> LoginAsync(UserLoginDto dto);
        Task<UserResponseDto> UpdateAsync(Guid id, UserUpdateDto dto);
        Task<UserResponseDto> ChangePasswordAsync(Guid id, UserChangePasswordDto dto);
        Task DeleteAsync(Guid id);
    }
}
