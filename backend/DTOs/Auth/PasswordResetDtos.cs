using System.ComponentModel.DataAnnotations;
namespace LibraryManagementSystem_BE.DTOs.Auth;
public class ForgotPasswordRequestDto
{
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
}
public class ResetPasswordRequestDto
{
    [Required] public string Token { get; set; } = string.Empty;
    [Required, MinLength(8), MaxLength(100)] public string NewPassword { get; set; } = string.Empty;
    [Required, Compare(nameof(NewPassword))] public string ConfirmPassword { get; set; } = string.Empty;
}
