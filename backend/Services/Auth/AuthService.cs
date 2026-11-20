using System.Security.Cryptography;
using System.Text;
using LibraryManagementSystem_BE.Configurations;
using LibraryManagementSystem_BE.DTOs.Auth;
using LibraryManagementSystem_BE.DTOs.Users;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories.Auth.Interfaces;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Services.Auth.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Google.Apis.Auth;

namespace LibraryManagementSystem_BE.Services.Auth
{
    public class AuthService : IAuthService
    {
        private readonly LibraryManagementSystem_BE.Repositories.IUserRepository _userRepository;
        private readonly IRefreshTokenRepository _refreshTokenRepository;
        private readonly IJwtService _jwtService;
        private readonly IPasswordHasher _passwordHasher;
        private readonly JwtSettings _settings;
        private readonly GoogleAuthSettings _googleAuthSettings;

        public AuthService(
            LibraryManagementSystem_BE.Repositories.IUserRepository userRepository,
            IRefreshTokenRepository refreshTokenRepository,
            IJwtService jwtService,
            IPasswordHasher passwordHasher,
            IOptions<JwtSettings> options,
            IOptions<GoogleAuthSettings> googleAuthOptions)
        {
            _userRepository = userRepository;
            _refreshTokenRepository = refreshTokenRepository;
            _jwtService = jwtService;
            _passwordHasher = passwordHasher;
            _settings = options.Value;
            _googleAuthSettings = googleAuthOptions.Value;
        }

        public async Task<LoginResponseDto> LoginAsync(LoginRequestDto request)
        {
            var email = request.Email.Trim();
            var user = await _userRepository.GetByEmailAsync(email);
            if (user == null || !_passwordHasher.Verify(request.Password, user.PasswordHash, user.PasswordSalt))
                throw new UnauthorizedAccessException("Invalid email or password.");

            if (user.Status != UserStatus.Active)
                throw new UnauthorizedAccessException("User account is not active.");

            var (accessToken, accessTokenExpiresAt) = _jwtService.CreateAccessToken(user);
            var refreshToken = CreateRefreshToken();
            await _refreshTokenRepository.AddAsync(new RefreshToken
            {
                UserId = user.Id,
                TokenHash = HashToken(refreshToken),
                ExpiresAt = DateTime.UtcNow.AddDays(_settings.RefreshTokenDays)
            });
            await _refreshTokenRepository.SaveChangesAsync();

            return new LoginResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken,
                AccessTokenExpiresAt = accessTokenExpiresAt,
                UserId = user.Id,
                Email = user.Email,
                FullName = user.FullName,
                Role = user.Role?.Name
            };
        }


        public async Task<LoginResponseDto> GoogleLoginAsync(
            GoogleLoginRequestDto request)
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(
                request.IdToken,
                new GoogleJsonWebSignature.ValidationSettings
                {
                    Audience = new[] { _googleAuthSettings.ClientId }
                }
            );

            if (string.IsNullOrWhiteSpace(payload.Subject) ||
                string.IsNullOrWhiteSpace(payload.Email) ||
                payload.EmailVerified != true)
            {
                throw new UnauthorizedAccessException(
                    "Google account information is invalid."
                );
            }

            var user = await _userRepository
                .GetByGoogleSubjectIdAsync(payload.Subject);

            if (user == null)
            {
                user = await _userRepository.GetByEmailAsync(
                    payload.Email.Trim()
                );

                if (user != null)
                {
                    user.GoogleSubjectId = payload.Subject;

                    await _userRepository.UpdateAsync(user);
                    await _userRepository.SaveChangesAsync();
                }
            }

            if (user == null)
            {
                var memberRole = await _userRepository
                    .GetRoleByNameAsync("Member");

                if (memberRole == null)
                    throw new InvalidOperationException(
                        "Member role is not configured."
                    );

                var randomPassword = Convert.ToBase64String(
                    RandomNumberGenerator.GetBytes(48)
                );

                _passwordHasher.CreateHash(
                    randomPassword,
                    out var passwordHash,
                    out var passwordSalt
                );

                user = new User
                {
                    Id = Guid.NewGuid(),
                    RoleId = memberRole.Id,
                    Role = memberRole,
                    UserCode = GenerateUserCode(),
                    Email = payload.Email.Trim(),
                    FullName = payload.Name ?? payload.Email,
                    AvatarUrl = payload.Picture,
                    GoogleSubjectId = payload.Subject,
                    PasswordHash = passwordHash,
                    PasswordSalt = passwordSalt,
                    Status = UserStatus.Active,
                    CreatedAt = DateTime.UtcNow
                };

                await _userRepository.AddAsync(user);
                await _userRepository.SaveChangesAsync();
            }

            if (user.Status != UserStatus.Active)
                throw new UnauthorizedAccessException(
                    "User account is not active."
                );

            var (accessToken, expiresAt) =
                _jwtService.CreateAccessToken(user);

            var refreshToken = CreateRefreshToken();

            await _refreshTokenRepository.AddAsync(new RefreshToken
            {
                UserId = user.Id,
                TokenHash = HashToken(refreshToken),
                ExpiresAt = DateTime.UtcNow.AddDays(
                    _settings.RefreshTokenDays
                )
            });

            await _refreshTokenRepository.SaveChangesAsync();

            return new LoginResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken,
                AccessTokenExpiresAt = expiresAt,
                UserId = user.Id,
                Email = user.Email,
                FullName = user.FullName,
                Role = user.Role?.Name
            };
        }


        public async Task<UserResponseDto> RegisterAsync(RegisterRequestDto request)
        {
            var email = request.Email.Trim();
            if (await _userRepository.GetByEmailAsync(email) != null)
                throw new InvalidOperationException("Email already exists.");

            var memberRole = await _userRepository.GetRoleByNameAsync("Member");
            if (memberRole == null)
                throw new InvalidOperationException("Member role is not configured.");

            _passwordHasher.CreateHash(request.Password, out var passwordHash, out var passwordSalt);
            var user = new User
            {
                Id = Guid.NewGuid(),
                RoleId = memberRole.Id,
                UserCode = GenerateUserCode(),
                Email = email,
                PasswordHash = passwordHash,
                PasswordSalt = passwordSalt,
                FullName = request.FullName.Trim(),
                PhoneNumber = request.PhoneNumber,
                DateOfBirth = request.DateOfBirth,
                Gender = request.Gender,
                Address = request.Address,
                Status = UserStatus.Active,
                CreatedAt = DateTime.UtcNow,
                Role = memberRole
            };

            await _userRepository.AddAsync(user);
            await _userRepository.SaveChangesAsync();
            return MapToResponseDto(user);
        }

        public async Task<RefreshTokenResponseDto> RefreshAsync(RefreshTokenRequestDto request)
        {
            var storedToken = await _refreshTokenRepository.GetByTokenHashAsync(HashToken(request.RefreshToken));
            var now = DateTime.UtcNow;
            if (storedToken?.User == null || storedToken.RevokedAt != null || storedToken.ExpiresAt <= now ||
                storedToken.User.Status != UserStatus.Active)
                throw new UnauthorizedAccessException("Refresh token is invalid or expired.");

            var newRefreshToken = CreateRefreshToken();
            storedToken.RevokedAt = now;
            await _refreshTokenRepository.AddAsync(new RefreshToken
            {
                UserId = storedToken.UserId,
                TokenHash = HashToken(newRefreshToken),
                ExpiresAt = now.AddDays(_settings.RefreshTokenDays)
            });

            try
            {
                await _refreshTokenRepository.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                throw new UnauthorizedAccessException("Refresh token has already been used.");
            }

            var (accessToken, accessTokenExpiresAt) = _jwtService.CreateAccessToken(storedToken.User);
            return new RefreshTokenResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = newRefreshToken,
                AccessTokenExpiresAt = accessTokenExpiresAt
            };
        }

        public async Task RevokeAsync(RefreshTokenRequestDto request)
        {
            var storedToken = await _refreshTokenRepository.GetByTokenHashAsync(HashToken(request.RefreshToken));
            if (storedToken == null || storedToken.RevokedAt != null)
                return;

            storedToken.RevokedAt = DateTime.UtcNow;
            await _refreshTokenRepository.SaveChangesAsync();
        }

        private static string CreateRefreshToken()
        {
            return Convert.ToBase64String(RandomNumberGenerator.GetBytes(64))
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');
        }

        private static string HashToken(string token)
        {
            return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
        }

        private static string GenerateUserCode()
        {
            return $"USR-{Random.Shared.Next(100000, 999999)}";
        }

        private static UserResponseDto MapToResponseDto(User user)
        {
            return new UserResponseDto
            {
                Id = user.Id,
                RoleId = user.RoleId,
                MembershipId = user.MembershipId,
                UserCode = user.UserCode,
                Email = user.Email,
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber,
                DateOfBirth = user.DateOfBirth,
                Gender = user.Gender,
                AvatarUrl = user.AvatarUrl,
                Address = user.Address,
                Status = user.Status,
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt,
                RoleName = user.Role?.Name
            };
        }
    }
}