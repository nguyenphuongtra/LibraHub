using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using LibraryManagementSystem_BE.DTOs.Notifications;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;

        public NotificationsController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetAll(
            [FromQuery] Guid? userId,
            [FromQuery] bool? isRead,
            [FromQuery] PaginationQuery pagination)
        {
            if (User.IsInRole("Member"))
            {
                userId = GetCurrentUserId();
            }

            var result = await _notificationService.GetAllAsync(userId, isRead, pagination.PageNumber, pagination.PageSize);
            return Ok(PaginationResult.Create(result.Items, result.Total, pagination));
        }

        [HttpGet("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetById(Guid id)
        {
            try
            {
                var notification = await _notificationService.GetByIdAsync(id);
                if (User.IsInRole("Member") && notification.UserId != GetCurrentUserId())
                {
                    return Forbid();
                }

                return Ok(notification);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Librarian")]
        [ProducesResponseType(StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Create(NotificationCreateDto dto)
        {
            try
            {
                var created = await _notificationService.CreateAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Update(Guid id, NotificationUpdateDto dto)
        {
            try
            {
                var updated = await _notificationService.UpdateAsync(id, dto);
                return Ok(updated);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("{id:guid}/read")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> MarkAsRead(Guid id)
        {
            try
            {
                var existing = await _notificationService.GetByIdAsync(id);
                if (User.IsInRole("Member") && existing.UserId != GetCurrentUserId())
                {
                    return Forbid();
                }

                var updated = await _notificationService.MarkAsReadAsync(id);
                return Ok(updated);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("read-all")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> MarkAllAsRead([FromQuery] Guid userId)
        {
            if (User.IsInRole("Member"))
            {
                userId = GetCurrentUserId();
            }

            try
            {
                var count = await _notificationService.MarkAllAsReadAsync(userId);
                return Ok(new { updated = count });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Delete(Guid id)
        {
            try
            {
                await _notificationService.DeleteAsync(id);
                return NoContent();
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        private Guid GetCurrentUserId()
        {
            return Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        }
    }
}