using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models
{
    [Table("Reservations")]
    public class Reservation
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid UserId { get; set; }

        [Required]
        public Guid BookId { get; set; }

        public DateTime ReservationDate { get; set; } = DateTime.UtcNow;

        public DateOnly? ExpiredDate { get; set; }

        [MaxLength(20)]
        [Column(TypeName = "varchar(20)")]
        public string? Status { get; set; }

        public int? QueuePosition { get; set; }

        [MaxLength(255)]
        public string? Note { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        public DateTime? DeletedAt { get; set; }

        public Guid? BookCopyId { get; set; }
        public DateTime? PickupExpiresAt { get; set; }

        [Timestamp]
        public byte[] RowVersion { get; set; } = Array.Empty<byte>();

        // Navigation property
        [ForeignKey(nameof(UserId))]
        public User? User { get; set; }

        [ForeignKey(nameof(BookId))]
        public Book? Book { get; set; }

        [ForeignKey(nameof(BookCopyId))]
        public BookCopies? BookCopy { get; set; }
    }
}
