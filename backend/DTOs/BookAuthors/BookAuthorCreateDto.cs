using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.BookAuthors
{
    public class BookAuthorCreateDto
    {
        [Required]
        public Guid BookId { get; set; }

        [Required]
        public Guid AuthorId { get; set; }
    }
}
