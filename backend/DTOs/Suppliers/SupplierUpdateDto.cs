using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Suppliers
{
    public class SupplierUpdateDto
    {
        [Required(ErrorMessage = "Supplier name is required.")]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? ContactPerson { get; set; }

        [MaxLength(20)]
        [Phone(ErrorMessage = "Invalid phone number.")]
        public string? Phone { get; set; }

        [MaxLength(255)]
        [EmailAddress(ErrorMessage = "Invalid email format.")]
        public string? Email { get; set; }

        [MaxLength(255)]
        public string? Address { get; set; }

        public bool Status { get; set; } = true;
    }
}
