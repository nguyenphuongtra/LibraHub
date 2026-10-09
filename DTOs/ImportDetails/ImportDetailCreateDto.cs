using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.ImportDetails
{
    public class ImportDetailCreateDto
    {
        [Required(ErrorMessage = "Import receipt is required.")]
        public Guid ImportReceiptId { get; set; }

        [Required(ErrorMessage = "Book is required.")]
        public Guid BookId { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be at least 1.")]
        public int Quantity { get; set; }

        [Range(0, 99999999.99, ErrorMessage = "Unit price must be between 0 and 99,999,999.99.")]
        public decimal UnitPrice { get; set; }
    }
}
