using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Reservations
{
    public class ReservationUpdateDto
    {
        [MaxLength(20, ErrorMessage = "Status cannot exceed 20 characters.")]
        public string? Status { get; set; }

        public int? QueuePosition { get; set; }

        public DateOnly? ExpiredDate { get; set; }

        [MaxLength(255, ErrorMessage = "Note cannot exceed 255 characters.")]
        public string? Note { get; set; }
    }
}
