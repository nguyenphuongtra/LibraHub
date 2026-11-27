using System;

namespace LibraryManagementSystem_BE.DTOs.Borrowings
{
    public class BorrowingResponseDto
    {
        public List<BorrowingDetailResponseDto> Details { get; set; } = new();
        public Guid? MembershipId { get; set; }
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string? BorrowerName { get; set; }
        public Guid LibrarianId { get; set; }
        public DateTime BorrowDate { get; set; }
        public DateOnly? DueDate { get; set; }
        public DateTime? ReturnDate { get; set; }
        public string? Status { get; set; }
        public string? Note { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
