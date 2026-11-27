
using System.Security.Claims;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.DTOs.Users;
using LibraryManagementSystem_BE.Exceptions;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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
        public async Task<ActionResult<PagedResult<UserResponseDto>>> GetAll(
            [FromQuery] UserQueryParameters queryParams)
        {
            var result = await _userService.GetAllAsync(queryParams);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create([FromBody] AdminUserCreateDto dto)
        {
            var user = await _userService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = user.Id }, user);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            if (!CanAccessUser(id))
                return Forbid();

            var user = await _userService.GetByIdAsync(id);

            if (user == null)
                throw new NotFoundException("User not found.");

            return Ok(user);
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> Update(
            Guid id,
            [FromBody] UserUpdateDto dto)
        {
            if (!CanAccessUser(id))
                return Forbid();

            var user = await _userService.UpdateAsync(id, dto);

            return Ok(new
            {
                message = "User updated successfully.",
                data = user
            });
        }

        [HttpPut("{id:guid}/change-password")]
        public async Task<IActionResult> ChangePassword(
            Guid id,
            [FromBody] UserChangePasswordDto dto)
        {
            if (!IsCurrentUser(id))
                return Forbid();

            var user = await _userService.ChangePasswordAsync(id, dto);

            return Ok(new
            {
                message = "Password changed successfully.",
                data = user
            });
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(Guid id)
        {
            await _userService.DeleteAsync(id);

            return Ok(new
            {
                message = "User deleted successfully."
            });
        }

        private bool CanAccessUser(Guid id)
        {
            return User.IsInRole("Admin")
                || User.IsInRole("Librarian")
                || IsCurrentUser(id);
        }

        private bool IsCurrentUser(Guid id)
        {
            return Guid.TryParse(
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                out var currentUserId
            ) && currentUserId == id;
        }
    }
}
