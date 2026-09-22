using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Authors
{
    public class AuthorUpdateDto
    {
        [Required(ErrorMessage = "Author name is required.")]
        [MaxLength(150, ErrorMessage = "Author name cannot exceed 150 characters.")]
        public string Name { get; set; } = string.Empty;

        public string? Bio { get; set; }

        [MaxLength(60, ErrorMessage = "Nationality cannot exceed 60 characters.")]
        public string? Nationality { get; set; }
    }
}
