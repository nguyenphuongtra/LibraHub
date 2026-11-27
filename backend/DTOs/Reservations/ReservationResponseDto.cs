using System;

namespace LibraryManagementSystem_BE.DTOs.Reservations
{
    public class ReservationResponseDto
    {
        public Guid? BookCopyId { get; set; }
        public string? BookTitle { get; set; }
        public string? CoverImageUrl { get; set; }
        public string? CopyCode { get; set; }
        public DateTime? PickupExpiresAt { get; set; }
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public Guid BookId { get; set; }
        public DateTime ReservationDate { get; set; }
        public DateOnly? ExpiredDate { get; set; }
        public string? Status { get; set; }
        public int? QueuePosition { get; set; }
        public string? Note { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
