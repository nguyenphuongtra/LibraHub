using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Borrowings
{
    public class BorrowingRenewRequestDto
    {
        public Guid? BookCopyId { get; set; }

        [MaxLength(300)]
        public string? Note { get; set; }
    }
}
