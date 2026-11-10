using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reviews;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReviewsController : ControllerBase
    {
        private readonly IReviewService _reviewService;

        public ReviewsController(IReviewService reviewService)
        {
            _reviewService = reviewService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll(
            [FromQuery] Guid? userId,
            [FromQuery] Guid? bookId,
            [FromQuery] PaginationQuery pagination)
        {
            var result = await _reviewService.GetAllAsync(userId, bookId, pagination.PageNumber, pagination.PageSize);
            return Ok(PaginationResult.Create(result.Items, result.Total, pagination));
        }

        [HttpGet("{id:guid}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(Guid id)
        {
            var review = await _reviewService.GetByIdAsync(id);
            if (review == null)
                return NotFound(new { message = "Review not found." });

            return Ok(review);
        }

        [HttpPost]
        [Authorize(Roles = "Member")]
        public async Task<IActionResult> Create([FromBody] ReviewCreateDto dto)
        {
            dto.UserId = GetCurrentUserId();
            dto.Status = null;

            try
            {
                var review = await _reviewService.CreateAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = review.Id }, new { message = "Review created successfully.", data = review });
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

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> Update(Guid id, [FromBody] ReviewUpdateDto dto)
        {
            var existingReview = await _reviewService.GetByIdAsync(id);
            if (existingReview == null)
                return NotFound(new { message = "Review not found." });
            if (User.IsInRole("Member") && existingReview.UserId != GetCurrentUserId())
                return Forbid();
            if (User.IsInRole("Member"))
                dto.Status = existingReview.Status;

            try
            {
                var review = await _reviewService.UpdateAsync(id, dto);
                return Ok(new { message = "Review updated successfully.", data = review });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var existingReview = await _reviewService.GetByIdAsync(id);
            if (existingReview == null)
                return NotFound(new { message = "Review not found." });
            if (User.IsInRole("Member") && existingReview.UserId != GetCurrentUserId())
                return Forbid();

            try
            {
                await _reviewService.DeleteAsync(id);
                return Ok(new { message = "Review deleted successfully." });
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