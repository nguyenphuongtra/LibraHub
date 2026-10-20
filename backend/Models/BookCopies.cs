using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem_BE.Models
{
    [Table("BookCopies")]
    public class BookCopies
    {
        [Key]
        public Guid Id { get; set; }
        
        [Required]
        public Guid BookId { get; set; }
        
        public Guid? ImportDetailId { get; set; }
        
        [MaxLength(50)]
        [Column(TypeName = "varchar(50)")]
        public string? CopyCode { get; set; }
        
        public Guid? LocationId { get; set; }
        
        [MaxLength(20)]
        [Column(TypeName = "varchar(20)")]
        public string? Status { get; set; }
        
        [MaxLength(20)]
        [Column(TypeName = "varchar(20)")]
        public string? Condition { get; set; }
        
        public DateOnly? AcquisitionDate { get; set; }
        
        [Column(TypeName = "decimal(10,2)")]
        public decimal? Price { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? DeletedAt { get; set; }

        [Timestamp]
        public byte[] RowVersion { get; set; } = Array.Empty<byte>();

        // Navigation properties
        [ForeignKey(nameof(BookId))]
        public Book? Book { get; set; }
        
        [ForeignKey(nameof(LocationId))]
        public Location? Location { get; set; }
    }
}
