using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories.Auth.Interfaces
{
    public interface IRefreshTokenRepository
    {
        Task<RefreshToken?> GetByTokenHashAsync(string tokenHash);
        Task AddAsync(RefreshToken refreshToken);
        Task SaveChangesAsync();
    }
}