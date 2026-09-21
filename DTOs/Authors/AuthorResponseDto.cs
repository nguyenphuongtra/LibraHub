namespace LibraryManagementSystem_BE.DTOs.Authors
{
    public class AuthorResponseDto
    {
        public long Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Bio { get; set; }
        public string? Nationality { get; set; }
    }
}
