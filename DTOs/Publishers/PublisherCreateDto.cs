using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Publishers
{
    public class PublisherCreateDto
    {
        [Required(ErrorMessage = "Publisher name is required.")]
        [MaxLength(150, ErrorMessage = "Publisher name cannot exceed 150 characters.")]
        public string Name { get; set; } = string.Empty;

        [MaxLength(255, ErrorMessage = "Address cannot exceed 255 characters.")]
        public string? Address { get; set; }

        [MaxLength(20, ErrorMessage = "Phone number cannot exceed 20 characters.")]
        [Phone(ErrorMessage = "Invalid phone number format.")]
        public string? Phone { get; set; }

        [MaxLength(255, ErrorMessage = "Email cannot exceed 255 characters.")]
        [EmailAddress(ErrorMessage = "Invalid email format.")]
        public string? Email { get; set; }
    }
}
