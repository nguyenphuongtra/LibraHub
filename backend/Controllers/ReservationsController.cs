using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reservations;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/[controller]")]
    public class ReservationsController : ControllerBase
    {
        private readonly IReservationService _reservationService;

        public ReservationsController(IReservationService reservationService)
        {
            _reservationService = reservationService;
        }

        [HttpGet]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetAll(
            [FromQuery] Guid? userId,
            [FromQuery] Guid? bookId,
            [FromQuery] PaginationQuery pagination)
        {
            if (User.IsInRole("Member"))
                userId = GetCurrentUserId();

            var result = await _reservationService.GetAllAsync(userId, bookId, pagination.PageNumber, pagination.PageSize);
            return Ok(PaginationResult.Create(result.Items, result.Total, pagination));
        }

        [HttpGet("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var reservation = await _reservationService.GetByIdAsync(id);
            if (reservation == null)
                return NotFound(new { message = "Reservation not found." });
            if (User.IsInRole("Member") && reservation.UserId != GetCurrentUserId())
                return Forbid();

            return Ok(reservation);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Librarian,Member")]
        public async Task<IActionResult> Create([FromBody] ReservationCreateDto dto)
        {
            if (User.IsInRole("Member"))
                dto.UserId = GetCurrentUserId();

            try
            {
                var reservation = await _reservationService.CreateAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = reservation.Id }, new { message = "Reservation created successfully.", data = reservation });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id:guid}")]
        [Authorize(Roles = "Admin,Librarian")]
        public async Task<IActionResult> Update(Guid id, [FromBody] ReservationUpdateDto dto)
        {
            try
            {
                var reservation = await _reservationService.UpdateAsync(id, dto);
                return Ok(new { message = "Reservation updated successfully.", data = reservation });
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
                await _reservationService.DeleteAsync(id);
                return Ok(new { message = "Reservation deleted successfully." });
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
