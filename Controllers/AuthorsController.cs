using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Authors;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthorsController : ControllerBase
    {
        private readonly IAuthorService _authorService;

        public AuthorsController(IAuthorService authorService)
        {
            _authorService = authorService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword, [FromQuery] string? nationality)
        {
            var authors = await _authorService.GetAllAsync(keyword, nationality);
            return Ok(authors);
        }

        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetById(long id)
        {
            var author = await _authorService.GetByIdAsync(id);
            if (author == null)
                return NotFound(new { message = "Không tìm thấy tác giả." });

            return Ok(author);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] AuthorCreateDto dto)
        {
            try
            {
                var author = await _authorService.CreateAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = author.Id }, new { message = "Tạo tác giả thành công.", data = author });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPut("{id:long}")]
        public async Task<IActionResult> Update(long id, [FromBody] AuthorUpdateDto dto)
        {
            try
            {
                var author = await _authorService.UpdateAsync(id, dto);
                return Ok(new { message = "Cập nhật tác giả thành công.", data = author });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpDelete("{id:long}")]
        public async Task<IActionResult> Delete(long id)
        {
            try
            {
                await _authorService.DeleteAsync(id);
                return Ok(new { message = "Xóa tác giả thành công." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }
    }
}
