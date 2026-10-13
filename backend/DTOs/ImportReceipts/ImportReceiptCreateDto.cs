using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.ImportReceipts
{
    public class ImportReceiptCreateDto
    {
        [Required(ErrorMessage = "Supplier is required.")]
        public Guid SupplierId { get; set; }

        [Required(ErrorMessage = "Receipt code is required.")]
        [MaxLength(30)]
        public string ReceiptCode { get; set; } = string.Empty;

        public DateTime ImportDate { get; set; } = DateTime.UtcNow;

        [Required(ErrorMessage = "CreatedBy is required.")]
        public Guid CreatedBy { get; set; }

        [Range(0, double.MaxValue, ErrorMessage = "Total amount must be greater than or equal to 0.")]
        public decimal TotalAmount { get; set; }

        [MaxLength(500)]
        public string? Note { get; set; }
    }
}
