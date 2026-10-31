using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Auth;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Services.Auth.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services.Auth;
public sealed class PasswordResetService
{
    private readonly ApplicationDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IConfiguration _configuration;
    public PasswordResetService(ApplicationDbContext db, IPasswordHasher passwordHasher, IConfiguration configuration)
    { _db = db; _passwordHasher = passwordHasher; _configuration = configuration; }

    private static string Hash(string raw) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw)));
    public async Task RequestAsync(ForgotPasswordRequestDto request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email.Trim());
        if (user is null || user.Status != UserStatus.Active) return; // Avoid email enumeration.
        var host = _configuration["Email:SmtpHost"];
        var from = _configuration["Email:From"];
        var baseUrl = _configuration["Frontend:BaseUrl"];
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(from) || string.IsNullOrWhiteSpace(baseUrl))
            throw new InvalidOperationException("Password recovery email is not configured.");

        var raw = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var now = DateTime.UtcNow;
        // Limit the lifetime of active reset tokens. Tokens are not sent back in API responses.
        var previous = await _db.Set<PasswordResetToken>().Where(t => t.UserId == user.Id && t.UsedAt == null).ToListAsync();
        foreach (var t in previous) t.UsedAt = now;
        _db.Set<PasswordResetToken>().Add(new PasswordResetToken {
            UserId = user.Id, TokenHash = Hash(raw), ExpiresAt = now.AddMinutes(15), CreatedAt = now
        });
        await _db.SaveChangesAsync();
        var link = baseUrl.TrimEnd('/') + "/reset-password?token=" + Uri.EscapeDataString(raw);
        using var message = new MailMessage(from, user.Email) {
            Subject = "LibraHub - Đặt lại mật khẩu",
            Body = "Bạn đã yêu cầu đặt lại mật khẩu. Truy cập đường dẫn sau (có hiệu lực 15 phút):\n" +
                   link + "\n\nNếu bạn không yêu cầu, hãy bỏ qua email này."
        };
        using var client = new SmtpClient(host, int.TryParse(_configuration["Email:SmtpPort"], out var port) ? port : 587) {
            EnableSsl = true,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 15000
        };
        var username = _configuration["Email:Username"];
        var password = _configuration["Email:Password"];
        if (!string.IsNullOrWhiteSpace(username)) client.Credentials = new NetworkCredential(username, password);
        await client.SendMailAsync(message);
    }

    public async Task<bool> ResetAsync(ResetPasswordRequestDto request)
    {
        if (request.Token.Length != 64 || !request.Token.All(Uri.IsHexDigit)) return false;
        var hash = Hash(request.Token);
        var now = DateTime.UtcNow;
        var reset = await _db.Set<PasswordResetToken>().Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash && t.UsedAt == null && t.ExpiresAt > now);
        if (reset?.User is null || reset.User.Status != UserStatus.Active) return false;

        _passwordHasher.CreateHash(request.NewPassword, out var passwordHash, out var passwordSalt);
        reset.User.PasswordHash = passwordHash;
        reset.User.PasswordSalt = passwordSalt;
        reset.User.UpdatedAt = now;
        reset.UsedAt = now;
        var otherTokens = await _db.Set<PasswordResetToken>()
            .Where(t => t.UserId == reset.UserId && t.Id != reset.Id && t.UsedAt == null).ToListAsync();
        foreach (var t in otherTokens) t.UsedAt = now;
        // Invalidate existing login refresh tokens after changing the password.
        var refreshTokens = await _db.RefreshTokens.Where(t => t.UserId == reset.UserId && t.RevokedAt == null).ToListAsync();
        foreach (var t in refreshTokens) t.RevokedAt = now;
        await _db.SaveChangesAsync();
        return true;
    }
}
