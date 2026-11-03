using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Notifications;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class NotificationService : INotificationService
    {
        private readonly INotificationRepository _repository;
        private readonly IUserRepository _userRepository;

        public NotificationService(INotificationRepository repository, IUserRepository userRepository)
        {
            _repository = repository;
            _userRepository = userRepository;
        }

        public async Task<(IEnumerable<NotificationResponseDto> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            bool? isRead = null,
            int page = 1,
            int pageSize = 20)
        {
            var (notifications, total) = await _repository.GetAllAsync(userId, isRead, page, pageSize);
            return (notifications.Select(ToDto), total);
        }

        public async Task<NotificationResponseDto> GetByIdAsync(Guid id)
        {
            var notification = await _repository.GetByIdAsync(id);
            if (notification == null)
            {
                throw new KeyNotFoundException($"Notification with Id = {id} was not found.");
            }

            return ToDto(notification);
        }

        public async Task<NotificationResponseDto> CreateAsync(NotificationCreateDto dto)
        {
            if (await _userRepository.GetByIdAsync(dto.UserId) == null)
            {
                throw new KeyNotFoundException($"User with Id = {dto.UserId} was not found.");
            }

            var notification = new Notification
            {
                Id = Guid.NewGuid(),
                UserId = dto.UserId,
                Type = dto.Type.Trim(),
                Title = dto.Title.Trim(),
                Content = dto.Content.Trim(),
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(notification);

            var created = await _repository.GetByIdAsync(notification.Id);
            return ToDto(created!);
        }

        public async Task<NotificationResponseDto> UpdateAsync(Guid id, NotificationUpdateDto dto)
        {
            var notification = await _repository.GetByIdAsync(id);
            if (notification == null)
            {
                throw new KeyNotFoundException($"Notification with Id = {id} was not found.");
            }

            notification.Type = dto.Type.Trim();
            notification.Title = dto.Title.Trim();
            notification.Content = dto.Content.Trim();

            await _repository.UpdateAsync(notification);
            return ToDto(notification);
        }

        public async Task<NotificationResponseDto> MarkAsReadAsync(Guid id)
        {
            var notification = await _repository.GetByIdAsync(id);
            if (notification == null)
            {
                throw new KeyNotFoundException($"Notification with Id = {id} was not found.");
            }

            if (!notification.IsRead)
            {
                notification.IsRead = true;
                await _repository.UpdateAsync(notification);
            }

            return ToDto(notification);
        }

        public async Task<int> MarkAllAsReadAsync(Guid userId)
        {
            if (await _userRepository.GetByIdAsync(userId) == null)
            {
                throw new KeyNotFoundException($"User with Id = {userId} was not found.");
            }

            return await _repository.MarkAllAsReadAsync(userId);
        }

        public async Task DeleteAsync(Guid id)
        {
            var notification = await _repository.GetByIdAsync(id);
            if (notification == null)
            {
                throw new KeyNotFoundException($"Notification with Id = {id} was not found.");
            }

            await _repository.SoftDeleteAsync(notification);
        }

        private static NotificationResponseDto ToDto(Notification n) => new()
        {
            Id = n.Id,
            UserId = n.UserId,
            UserFullName = n.User?.FullName,
            Type = n.Type,
            Title = n.Title,
            Content = n.Content,
            IsRead = n.IsRead,
            CreatedAt = n.CreatedAt,
            UpdatedAt = n.UpdatedAt
        };
    }
}
