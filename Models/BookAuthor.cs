using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models
{
    [Table("BookAuthors")]
    public class BookAuthor
    {
        public Guid BookId { get; set; }
        public Guid AuthorId { get; set; }

        public virtual Book? Book { get; set; }
        public virtual Author? Author { get; set; }
    }
}
