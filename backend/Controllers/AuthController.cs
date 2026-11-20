using LibraryManagementSystem_BE.DTOs.Auth;
using LibraryManagementSystem_BE.DTOs.Users;
using LibraryManagementSystem_BE.Services.Auth.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly LibraryManagementSystem_BE.Services.Auth.PasswordResetService _reset;

        public AuthController(IAuthService authService, LibraryManagementSystem_BE.Services.Auth.PasswordResetService reset)
        {
            _authService = authService;
            _reset = reset;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterRequestDto request)
        {
            try
            {
                var user = await _authService.RegisterAsync(request);
                return Ok(new { message = "User registered successfully.", data = user });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginRequestDto request)
        {
            try
            {
                return Ok(await _authService.LoginAsync(request));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
        }

        [HttpPost("google")]
        public async Task<IActionResult> GoogleLogin(
    GoogleLoginRequestDto request)
        {
            try
            {
                var result = await _authService.GoogleLoginAsync(request);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
            catch (Google.Apis.Auth.InvalidJwtException)
            {
                return Unauthorized(new
                {
                    message = "Google ID Token is invalid."
                });
            }
        }
        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh(RefreshTokenRequestDto request)
        {
            try
            {
                return Ok(await _authService.RefreshAsync(request));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
        }

        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword(ForgotPasswordRequestDto request)
        {
            await _reset.RequestAsync(request);
            return Ok(new { message = "If your account exists, a reset link has been sent." });
        }

        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword(ResetPasswordRequestDto request)
        {
            if (!await _reset.ResetAsync(request))
                return BadRequest(new { message = "Reset link is invalid or expired." });
            return Ok(new { message = "Password changed successfully." });
        }

        [HttpPost("revoke")]
        public async Task<IActionResult> Revoke(RefreshTokenRequestDto request)
        {
            await _authService.RevokeAsync(request);
            return NoContent();
        }
    }
}