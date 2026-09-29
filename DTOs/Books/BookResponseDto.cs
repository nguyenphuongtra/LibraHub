namespace LibraryManagementSystem_BE.DTOs.Books
{
    public class BookResponseDto
    {
        public Guid Id { get; set; }
        public string ISBN { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public short PublicationYear { get; set; }
        public string? Language { get; set; }
        public int PageCount { get; set; }
        public Guid CategoryId { get; set; }
        public string? CategoryName { get; set; }
        public Guid PublisherId { get; set; }
        public string? PublisherName { get; set; }
        public string? CoverImageUrl { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
