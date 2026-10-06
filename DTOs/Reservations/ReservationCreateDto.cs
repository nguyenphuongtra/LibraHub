using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Reservations
{
    public class ReservationCreateDto
    {
        [Required(ErrorMessage = "UserId is required.")]
        public Guid UserId { get; set; }

        [Required(ErrorMessage = "BookId is required.")]
        public Guid BookId { get; set; }

        [MaxLength(255, ErrorMessage = "Note cannot exceed 255 characters.")]
        public string? Note { get; set; }
    }
}
