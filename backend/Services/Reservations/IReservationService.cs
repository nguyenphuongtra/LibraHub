using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Reservations;

namespace LibraryManagementSystem_BE.Services
{
    public interface IReservationService
    {
        Task<(IEnumerable<ReservationResponseDto> Items, int Total)> GetAllAsync(
            Guid? userId = null,
            Guid? bookId = null,
            int page = 1,
            int pageSize = 20);
        Task<ReservationResponseDto?> GetByIdAsync(Guid id);
        Task<ReservationResponseDto> CreateAsync(ReservationCreateDto dto);
        Task<ReservationResponseDto> UpdateAsync(Guid id, ReservationUpdateDto dto);
        Task<ReservationResponseDto> CancelAsync(Guid id, Guid? ownerId = null);
        Task DeleteAsync(Guid id);
    }
}
