namespace LibraryManagementSystem_BE.DTOs.Categories
{
    public class CategoryResponseDto
    {
        public Guid Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public Guid? ParentId { get; set; }

        // Tên thể loại cha, tiện hiển thị cho FE mà không cần gọi thêm API
        public string? ParentName { get; set; }

        public string? Description { get; set; }
    }
}
