using System;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.BookCopies;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [BorrowingErrors]
    [Authorize]
    [Route("api/[controller]")]
    public class BookCopiesController : ControllerBase
    {
        private readonly IBookCopiesService _service;

        public BookCopiesController(IBookCopiesService service)
        {
            _service = service;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetAll(
            [FromQuery] Guid? bookId,
            [FromQuery, Range(1, 1000000)] int page = 1,
            [FromQuery, Range(1, 100)] int pageSize = 20)
        {
            var result = await _service.GetAllAsync(bookId, page, pageSize);
            return Ok(new { total = result.Total, page, pageSize, items = result.Items });
        }

        [HttpGet("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var result = await _service.GetByIdAsync(id);
            if (result == null) return NotFound(new { message = "Book copy not found" });
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Create([FromBody] BookCopyCreateDto dto)
        {
            var result = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, new { message = "Book copy created successfully", data = result });
        }

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Update(Guid id, [FromBody] BookCopyUpdateDto dto)
        {
            try
            {
                var result = await _service.UpdateAsync(id, dto);
                return Ok(new { message = "Book copy updated successfully", data = result });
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
                await _service.DeleteAsync(id);
                return Ok(new { message = "Book copy deleted successfully" });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }
    }
}
