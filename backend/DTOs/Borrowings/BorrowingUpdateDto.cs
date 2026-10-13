using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Borrowings
{
    public class BorrowingUpdateDto
    {
        public DateOnly? DueDate { get; set; }
        public DateTime? ReturnDate { get; set; }
        
        [MaxLength(20)]
        public string? Status { get; set; }
        
        [MaxLength(500)]
        public string? Note { get; set; }
    }
}
