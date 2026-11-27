using System;

namespace LibraryManagementSystem_BE.DTOs.BookCopies
{
    public class BookCopyResponseDto
    {
        public Guid Id { get; set; }
        public Guid BookId { get; set; }
        public string? BookTitle { get; set; }
        public Guid? ImportDetailId { get; set; }
        public string? CopyCode { get; set; }
        public Guid? LocationId { get; set; }
        public string? LocationCode { get; set; }
        public string? Status { get; set; }
        public string? Condition { get; set; }
        public DateOnly? AcquisitionDate { get; set; }
        public decimal? Price { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
