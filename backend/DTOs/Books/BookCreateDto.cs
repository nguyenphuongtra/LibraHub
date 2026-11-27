using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Books
{
    public class BookCreateDto
    {
        [Required, MaxLength(20)]
        public string ISBN { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }

        [Range(1, 9999)]
        public short PublicationYear { get; set; }

        [MaxLength(50)]
        public string? Language { get; set; }

        [Range(1, int.MaxValue)]
        public int PageCount { get; set; }

        [Required]
        public Guid CategoryId { get; set; }

        [Required]
        public Guid PublisherId { get; set; }

        public List<Guid> AuthorIds { get; set; } = new();

        [MaxLength(500), Url]
        public string? CoverImageUrl { get; set; }

        [Required, MaxLength(20)]
        public string Status { get; set; } = "Active";
    }
}
