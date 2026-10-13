using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Roles
{
    public class RoleUpdateDto
    {
        [Required]
        [MaxLength(50)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? Description { get; set; }
    }
}