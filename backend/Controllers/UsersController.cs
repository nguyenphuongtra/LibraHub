using System.Security.Claims;
using LibraryManagementSystem_BE.DTOs.Users;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;

        public UsersController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> GetAll(
            [FromQuery, Range(1, 1000000)] int page = 1,
            [FromQuery, Range(1, 100)] int pageSize = 20)
        {
            var result = await _userService.GetAllAsync(page, pageSize);
            return Ok(new { total = result.Total, page, pageSize, items = result.Items });
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            if (!CanAccessUser(id))
                return Forbid();

            var user = await _userService.GetByIdAsync(id);
            if (user == null)
                return NotFound(new { message = "User not found." });

            return Ok(user);
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> Update(Guid id, [FromBody] UserUpdateDto dto)
        {
            if (!CanAccessUser(id))
                return Forbid();

            try
            {
                var user = await _userService.UpdateAsync(id, dto);
                return Ok(new { message = "User updated successfully.", data = user });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id:guid}/change-password")]
        public async Task<IActionResult> ChangePassword(Guid id, [FromBody] UserChangePasswordDto dto)
        {
            if (!IsCurrentUser(id))
                return Forbid();

            try
            {
                var user = await _userService.ChangePasswordAsync(id, dto);
                return Ok(new { message = "Password changed successfully.", data = user });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(Guid id)
        {
            try
            {
                await _userService.DeleteAsync(id);
                return Ok(new { message = "User deleted successfully." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        private bool CanAccessUser(Guid id)
        {
            return User.IsInRole("Admin") || User.IsInRole("Librarian") || IsCurrentUser(id);
        }

        private bool IsCurrentUser(Guid id)
        {
            return Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var currentUserId) &&
                   currentUserId == id;
        }
    }
}
