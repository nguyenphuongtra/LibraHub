using LibraryManagementSystem_BE.DTOs.Books;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [BorrowingErrors]
    [Route("api/[controller]")]
    public class BooksController : ControllerBase
    {
        private readonly IBookService _bookService;

        public BooksController(IBookService bookService)
        {
            _bookService = bookService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? keyword,
            [FromQuery] Guid? categoryId,
            [FromQuery] Guid? publisherId,
            [FromQuery] Guid? authorId,
            [FromQuery] string? sortBy,
            [FromQuery] string? sortDirection,
            [FromQuery] PaginationQuery pagination)
        {
            var result = await _bookService.GetAllAsync(
                keyword,
                categoryId,
                publisherId,
                authorId,
                sortBy,
                sortDirection,
                pagination.PageNumber,
                pagination.PageSize);

            return Ok(PaginationResult.Create(result.Items, result.Total, pagination));
        }

        [HttpGet("{id:guid}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(Guid id)
        {
            var book = await _bookService.GetByIdAsync(id);

            if (book is null)
            {
                return NotFound(new
                {
                    message = "Book not found."
                });
            }

            return Ok(book);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Create(BookCreateDto dto)
        {
            try
            {
                var book = await _bookService.CreateAsync(dto);

                return CreatedAtAction(
                    nameof(GetById),
                    new { id = book.Id },
                    new
                    {
                        message = "Book created successfully.",
                        data = book
                    });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new
                {
                    message = ex.Message
                });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new
                {
                    message = ex.Message
                });
            }
        }

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Update(
            Guid id,
            BookUpdateDto dto)
        {
            try
            {
                var book = await _bookService.UpdateAsync(id, dto);

                return Ok(new
                {
                    message = "Book updated successfully.",
                    data = book
                });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new
                {
                    message = ex.Message
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new
                {
                    message = ex.Message
                });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new
                {
                    message = ex.Message
                });
            }
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Delete(Guid id)
        {
            try
            {
                await _bookService.DeleteAsync(id);

                return Ok(new
                {
                    message = "Book deleted successfully."
                });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new
                {
                    message = ex.Message
                });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }
    }
}
