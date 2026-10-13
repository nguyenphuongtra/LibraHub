using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories.Auth.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories.Auth
{
    public class RefreshTokenRepository : IRefreshTokenRepository
    {
        private readonly ApplicationDbContext _context;

        public RefreshTokenRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public Task<RefreshToken?> GetByTokenHashAsync(string tokenHash)
        {
            return _context.RefreshTokens
                .Include(token => token.User)
                    .ThenInclude(user => user!.Role)
                .FirstOrDefaultAsync(token => token.TokenHash == tokenHash);
        }

        public async Task AddAsync(RefreshToken refreshToken)
        {
            await _context.RefreshTokens.AddAsync(refreshToken);
        }

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}