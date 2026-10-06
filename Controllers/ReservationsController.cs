using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reservations;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReservationsController : ControllerBase
    {
        private readonly IReservationService _reservationService;

        public ReservationsController(IReservationService reservationService)
        {
            _reservationService = reservationService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] Guid? userId, [FromQuery] Guid? bookId)
        {
            var reservations = await _reservationService.GetAllAsync(userId, bookId);
            return Ok(reservations);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var reservation = await _reservationService.GetByIdAsync(id);
            if (reservation == null)
                return NotFound(new { message = "Reservation not found." });

            return Ok(reservation);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] ReservationCreateDto dto)
        {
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
    }
}
