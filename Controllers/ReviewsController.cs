using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reviews;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Mvc;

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
        public async Task<IActionResult> GetAll([FromQuery] Guid? userId, [FromQuery] Guid? bookId)
        {
            var reviews = await _reviewService.GetAllAsync(userId, bookId);
            return Ok(reviews);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var review = await _reviewService.GetByIdAsync(id);
            if (review == null)
                return NotFound(new { message = "Review not found." });

            return Ok(review);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] ReviewCreateDto dto)
        {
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
        public async Task<IActionResult> Update(Guid id, [FromBody] ReviewUpdateDto dto)
        {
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
        public async Task<IActionResult> Delete(Guid id)
        {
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
    }
}