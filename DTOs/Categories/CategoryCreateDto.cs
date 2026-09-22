using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Categories
{
    public class CategoryCreateDto
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        // Thể loại cha, để trống nếu là thể loại gốc
        public Guid? ParentId { get; set; }

        [MaxLength(255)]
        public string? Description { get; set; }
    }
}
