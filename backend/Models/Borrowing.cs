using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models
{
    [Table("Borrowings")]
    public class Borrowing
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid UserId { get; set; }

        public Guid? MembershipId { get; set; }
        public Membership? Membership { get; set; }

        [Required]
        public Guid LibrarianId { get; set; }

        public DateTime BorrowDate { get; set; } = DateTime.UtcNow;

        public DateOnly? DueDate { get; set; }

        public DateTime? ReturnDate { get; set; }

        [MaxLength(20)]
        [Column(TypeName = "varchar(20)")]
        public string? Status { get; set; }

        [MaxLength(500)]
        public string? Note { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? DeletedAt { get; set; }

        public ICollection<BorrowingDetail> Details { get; set; } = new List<BorrowingDetail>();

        // Navigation properties
        [ForeignKey(nameof(UserId))]
        public User? User { get; set; }

        [ForeignKey(nameof(LibrarianId))]
        public User? Librarian { get; set; }
    }
}
