using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Services.Auth.Interfaces
{
    public interface IJwtService
    {
        (string Token, DateTime ExpiresAt) CreateAccessToken(User user);
    }
}