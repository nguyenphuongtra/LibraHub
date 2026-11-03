using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reservations;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class ReservationService : IReservationService
    {
        private readonly IReservationRepository _reservationRepository;

        public ReservationService(IReservationRepository reservationRepository)
        {
            _reservationRepository = reservationRepository;
        }

        public async Task<(IEnumerable<ReservationResponseDto> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20)
        {
            var (reservations, total) = await _reservationRepository.GetAllAsync(userId, bookId, page, pageSize);
            return (reservations.Select(MapToResponseDto), total);
        }

        public async Task<ReservationResponseDto?> GetByIdAsync(Guid id)
        {
            var reservation = await _reservationRepository.GetByIdAsync(id);
            if (reservation == null) return null;

            return MapToResponseDto(reservation);
        }

        public async Task<ReservationResponseDto> CreateAsync(ReservationCreateDto dto)
        {
            var currentMaxQueue = await _reservationRepository.GetMaxQueuePositionAsync(dto.BookId);

            var reservation = new Reservation
            {
                Id = Guid.NewGuid(),
                UserId = dto.UserId,
                BookId = dto.BookId,
                ReservationDate = DateTime.UtcNow,
                Status = "Waiting",
                QueuePosition = currentMaxQueue + 1,
                Note = dto.Note?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            await _reservationRepository.AddAsync(reservation);
            await _reservationRepository.SaveChangesAsync();

            return MapToResponseDto(reservation);
        }

        public async Task<ReservationResponseDto> UpdateAsync(Guid id, ReservationUpdateDto dto)
        {
            var reservation = await _reservationRepository.GetByIdAsync(id);
            if (reservation == null)
                throw new KeyNotFoundException($"Reservation with ID {id} not found.");

            if (dto.Status != null) reservation.Status = dto.Status.Trim();
            if (dto.QueuePosition.HasValue) reservation.QueuePosition = dto.QueuePosition.Value;
            if (dto.ExpiredDate.HasValue) reservation.ExpiredDate = dto.ExpiredDate.Value;
            if (dto.Note != null) reservation.Note = dto.Note.Trim();

            reservation.UpdatedAt = DateTime.UtcNow;

            await _reservationRepository.UpdateAsync(reservation);
            await _reservationRepository.SaveChangesAsync();

            return MapToResponseDto(reservation);
        }

        public async Task DeleteAsync(Guid id)
        {
            var reservation = await _reservationRepository.GetByIdAsync(id);
            if (reservation == null)
                throw new KeyNotFoundException($"Reservation with ID {id} not found.");

            reservation.DeletedAt = DateTime.UtcNow;

            await _reservationRepository.UpdateAsync(reservation);
            await _reservationRepository.SaveChangesAsync();
        }

        private static ReservationResponseDto MapToResponseDto(Reservation r)
        {
            return new ReservationResponseDto
            {
                Id = r.Id,
                UserId = r.UserId,
                BookId = r.BookId,
                ReservationDate = r.ReservationDate,
                ExpiredDate = r.ExpiredDate,
                Status = r.Status,
                QueuePosition = r.QueuePosition,
                Note = r.Note,
                CreatedAt = r.CreatedAt,
                UpdatedAt = r.UpdatedAt
            };
        }
    }
}
