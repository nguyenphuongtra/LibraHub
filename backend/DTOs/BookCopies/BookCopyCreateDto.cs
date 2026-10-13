using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.BookCopies
{
    public class BookCopyCreateDto
    {
        [Required]
        public Guid BookId { get; set; }
        public Guid? ImportDetailId { get; set; }
        
        [MaxLength(50)]
        public string? CopyCode { get; set; }
        
        public Guid? LocationId { get; set; }
        
        [MaxLength(20)]
        public string? Status { get; set; }
        
        [MaxLength(20)]
        public string? Condition { get; set; }
        
        public DateOnly? AcquisitionDate { get; set; }
        public decimal? Price { get; set; }
    }
}
