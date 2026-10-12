using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Borrowings
{
    public class BorrowingCreateDto
    {
        [Required]
        public Guid UserId { get; set; }
        
        [Required]
        public Guid LibrarianId { get; set; }
        
        public DateOnly? DueDate { get; set; }
        
        [MaxLength(500)]
        public string? Note { get; set; }
    }
}
