using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Categories
{
    public class CategoryUpdateDto
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        public Guid? ParentId { get; set; }

        [MaxLength(255)]
        public string? Description { get; set; }
    }
}
