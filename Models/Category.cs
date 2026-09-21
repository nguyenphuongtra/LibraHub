using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models
{
    [Table("Categories")]
    public class Category
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        // Thể loại cha (hỗ trợ phân cấp cha-con theo tài liệu nghiệp vụ CAT-01)
        public Guid? ParentId { get; set; }

        [MaxLength(255)]
        public string? Description { get; set; }

        // Xóa mềm theo quy tắc BR-17: không xóa cứng dữ liệu đã có thể phát sinh liên kết (sách)
        public DateTime? DeletedAt { get; set; }

        [ForeignKey(nameof(ParentId))]
        public Category? Parent { get; set; }

        public ICollection<Category>? Children { get; set; } = new List<Category>();
    }
}
