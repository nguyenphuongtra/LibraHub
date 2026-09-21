using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Authors
{
    public class AuthorCreateDto
    {
        [Required(ErrorMessage = "Tên tác giả không được để trống")]
        [MaxLength(150, ErrorMessage = "Tên tác giả không được vượt quá 150 ký tự")]
        public string Name { get; set; } = string.Empty;

        public string? Bio { get; set; }

        [MaxLength(60, ErrorMessage = "Quốc tịch không được vượt quá 60 ký tự")]
        public string? Nationality { get; set; }
    }
}
