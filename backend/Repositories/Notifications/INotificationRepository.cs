using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.Models;

namespace LibraryManagementSystem_BE.Repositories
{
    public interface INotificationRepository
    {
        Task<(IEnumerable<Notification> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            bool? isRead = null,
            int page = 1,
            int pageSize = 20);
        Task<Notification?> GetByIdAsync(Guid id);
        Task AddAsync(Notification notification);
        Task UpdateAsync(Notification notification);
        Task SoftDeleteAsync(Notification notification);
        Task<int> MarkAllAsReadAsync(Guid userId);
    }
}
