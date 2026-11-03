using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Notifications;

namespace LibraryManagementSystem_BE.Services
{
    public interface INotificationService
    {
        Task<(IEnumerable<NotificationResponseDto> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            bool? isRead = null,
            int page = 1,
            int pageSize = 20);
        Task<NotificationResponseDto> GetByIdAsync(Guid id);
        Task<NotificationResponseDto> CreateAsync(NotificationCreateDto dto);
        Task<NotificationResponseDto> UpdateAsync(Guid id, NotificationUpdateDto dto);
        Task<NotificationResponseDto> MarkAsReadAsync(Guid id);
        Task<int> MarkAllAsReadAsync(Guid userId);
        Task DeleteAsync(Guid id);
    }
}
