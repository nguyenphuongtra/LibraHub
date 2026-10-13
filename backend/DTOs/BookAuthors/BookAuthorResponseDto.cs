namespace LibraryManagementSystem_BE.DTOs.BookAuthors
{
    public class BookAuthorResponseDto
    {
        public Guid BookId { get; set; }
        public string BookTitle { get; set; } = string.Empty;
        public Guid AuthorId { get; set; }
        public string AuthorName { get; set; } = string.Empty;
    }
}
