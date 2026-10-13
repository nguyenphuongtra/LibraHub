using LibraryManagementSystem_BE.DTOs.BookAuthors;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Route("api/book-authors")]
    public class BookAuthorsController : ControllerBase
    {
        private readonly IBookAuthorService _bookAuthorService;

        public BookAuthorsController(IBookAuthorService bookAuthorService)
        {
            _bookAuthorService = bookAuthorService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll(
            [FromQuery] Guid? bookId,
            [FromQuery] Guid? authorId)
        {
            return Ok(
                await _bookAuthorService.GetAllAsync(
                    bookId,
                    authorId));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Create(
            [FromBody] BookAuthorCreateDto dto)
        {
            try
            {
                var result = await _bookAuthorService.CreateAsync(dto);

                return Ok(new
                {
                    message = "Author linked to book successfully.",
                    data = result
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

        [HttpDelete("{bookId:guid}/{authorId:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Delete(
            Guid bookId,
            Guid authorId)
        {
            try
            {
                await _bookAuthorService.DeleteAsync(
                    bookId,
                    authorId);

                return Ok(new
                {
                    message = "Author removed from book successfully."
                });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new
                {
                    message = ex.Message
                });
            }
        }
    }
}
