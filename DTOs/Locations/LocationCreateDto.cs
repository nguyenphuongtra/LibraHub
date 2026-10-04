using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Locations
{
    public class LocationCreateDto
    {
        [Required(ErrorMessage = "Location code is required.")]
        [MaxLength(30)]
        public string Code { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? Description { get; set; }
    }
}
