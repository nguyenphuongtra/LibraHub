using System;
using System.Security.Claims;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Borrowings;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/[controller]")]
    public class BorrowingsController : ControllerBase
    {
        private readonly IBorrowingService _service;

        public BorrowingsController(IBorrowingService service)
        {
            _service = service;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetAll([FromQuery] Guid? userId)
        {
            if (User.IsInRole("Member"))
                userId = GetCurrentUserId();

            var result = await _service.GetAllAsync(userId);
            return Ok(result);
        }

        [HttpGet("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var result = await _service.GetByIdAsync(id);
            if (result == null) return NotFound(new { message = "Borrowing record not found" });

            if (User.IsInRole("Member") && result.UserId != GetCurrentUserId())
                return Forbid();

            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Create([FromBody] BorrowingCreateDto dto)
        {
            var result = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, new { message = "Borrowing record created successfully", data = result });
        }

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Update(Guid id, [FromBody] BorrowingUpdateDto dto)
        {
            try
            {
                var result = await _service.UpdateAsync(id, dto);
                return Ok(new { message = "Borrowing record updated successfully", data = result });
            }
            catch (Exception ex)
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
                await _service.DeleteAsync(id);
                return Ok(new { message = "Borrowing record deleted successfully" });
            }
            catch (Exception ex)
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
