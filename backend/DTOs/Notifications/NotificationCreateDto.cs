using System;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Notifications
{
    public class NotificationCreateDto
    {
        [Required(ErrorMessage = "Recipient is required.")]
        public Guid UserId { get; set; }

        [Required(ErrorMessage = "Notification type is required.")]
        [MaxLength(30)]
        public string Type { get; set; } = string.Empty;

        [Required(ErrorMessage = "Title is required.")]
        [MaxLength(255)]
        public string Title { get; set; } = string.Empty;

        [Required(ErrorMessage = "Content is required.")]
        [MaxLength(1000)]
        public string Content { get; set; } = string.Empty;
    }
}
