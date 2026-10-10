using System;

namespace LibraryManagementSystem_BE.DTOs.ImportDetails
{
    public class ImportDetailResponseDto
    {
        public Guid Id { get; set; }
        public Guid ImportReceiptId { get; set; }
        public string? ReceiptCode { get; set; }
        public Guid BookId { get; set; }
        public string? BookTitle { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal TotalPrice { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
