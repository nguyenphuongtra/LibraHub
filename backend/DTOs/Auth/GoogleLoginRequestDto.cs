using System;

using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Auth
{
    public class GoogleLoginRequestDto
    {
        [Required]
        public string IdToken { get; set; } = string.Empty;
    }
}
