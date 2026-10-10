using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.BookCopies
{
    public class BookCopyUpdateDto
    {
        [MaxLength(50)]
        public string? CopyCode { get; set; }
        
        public Guid? LocationId { get; set; }
        
        [MaxLength(20)]
        public string? Status { get; set; }
        
        [MaxLength(20)]
        public string? Condition { get; set; }
        
        public decimal? Price { get; set; }
    }
}
