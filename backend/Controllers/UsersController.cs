
using System.Security.Claims;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.DTOs.Files;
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
        private const long MaxAvatarSize = 2 * 1024 * 1024;
        private static readonly string[] AvatarExtensions = [".jpg", ".jpeg", ".png", ".webp"];

        private readonly IUserService _userService;
        private readonly IFileService _fileService;

        public UsersController(IUserService userService, IFileService fileService)
        {
            _userService = userService;
            _fileService = fileService;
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

        [HttpPost("{id:guid}/avatar")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(MaxAvatarSize + 64 * 1024)]
        public async Task<IActionResult> UploadAvatar(
            Guid id,
            [FromForm] FileUploadDto dto,
            CancellationToken cancellationToken)
        {
            // Chỉ chủ tài khoản mới được đổi ảnh của mình.
            if (!IsCurrentUser(id))
                return Forbid();

            var file = dto.File;

            if (file == null || file.Length == 0)
                return BadRequest(new { message = "Vui lòng chọn một ảnh." });

            if (file.Length > MaxAvatarSize)
                return BadRequest(new { message = "Ảnh đại diện tối đa 2 MB." });

            var extension = Path.GetExtension(file.FileName);

            if (!AvatarExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase))
                return BadRequest(new { message = "Chỉ chấp nhận ảnh JPG, PNG hoặc WebP." });

            FileResponseDto uploaded;

            try
            {
                // FileService kiểm tra thêm chữ ký file (magic bytes) để chặn file giả đuôi ảnh.
                uploaded = await _fileService.UploadAsync(dto, cancellationToken);
            }
            catch (InvalidDataException ex)
            {
                return BadRequest(new { message = ex.Message });
            }

            var current = await _userService.GetByIdAsync(id)
                ?? throw new NotFoundException("User not found.");

            var updated = await _userService.UpdateAsync(id, new UserUpdateDto
            {
                Email = current.Email,
                FullName = current.FullName,
                PhoneNumber = current.PhoneNumber,
                DateOfBirth = current.DateOfBirth,
                Gender = current.Gender,
                Address = current.Address,
                AvatarUrl = uploaded.DownloadUrl
            });

            return Ok(new
            {
                message = "Avatar updated successfully.",
                data = updated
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
