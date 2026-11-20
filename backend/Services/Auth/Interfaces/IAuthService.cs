using LibraryManagementSystem_BE.DTOs.Auth;
using LibraryManagementSystem_BE.DTOs.Users;

namespace LibraryManagementSystem_BE.Services.Auth.Interfaces
{
    public interface IAuthService
    {
        Task<UserResponseDto> RegisterAsync(RegisterRequestDto request);
        Task<LoginResponseDto> LoginAsync(LoginRequestDto request);
        Task<RefreshTokenResponseDto> RefreshAsync(RefreshTokenRequestDto request);
        Task RevokeAsync(RefreshTokenRequestDto request);
        Task<LoginResponseDto> GoogleLoginAsync(GoogleLoginRequestDto request);
    }
}