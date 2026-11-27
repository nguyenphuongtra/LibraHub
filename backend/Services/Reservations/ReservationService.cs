using Microsoft.EntityFrameworkCore;
using LibraryManagementSystem_BE.Data;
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

        private readonly ApplicationDbContext _context;
        private readonly ReservationQueue _queue;

        public ReservationService(IReservationRepository reservationRepository, ApplicationDbContext context, ReservationQueue queue)
        {
            _reservationRepository = reservationRepository;
            _context = context;
            _queue = queue;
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
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _queue.LockAsync();
            if (!await _context.Users.AnyAsync(u => u.Id == dto.UserId && u.DeletedAt == null && u.Status == UserStatus.Active))
                throw new ArgumentException("User does not exist or is inactive.");
            if (!await _context.Books.AnyAsync(b => b.Id == dto.BookId && b.DeletedAt == null && b.Status == "Active"))
                throw new ArgumentException("Book does not exist or is inactive.");
            if (!await _context.BookCopies.AnyAsync(c => c.BookId == dto.BookId && c.DeletedAt == null && c.Condition != "Lost" && c.Condition != "Damaged"))
                throw new InvalidOperationException("Book has no usable copies.");
            await _queue.ProcessAsync(dto.BookId);
            if (await _context.Reservations.AnyAsync(r => r.BookId == dto.BookId && r.UserId == dto.UserId && r.DeletedAt == null && (r.Status == "Waiting" || r.Status == "ReadyForPickup")))
                throw new InvalidOperationException("User already has an active reservation for this book.");
            var max = await _context.Reservations.Where(r => r.BookId == dto.BookId && r.Status == "Waiting" && r.DeletedAt == null)
                .MaxAsync(r => (int?)r.QueuePosition) ?? 0;
            var reservation = new Reservation
            {
                Id = Guid.NewGuid(), UserId = dto.UserId, BookId = dto.BookId,
                ReservationDate = DateTime.UtcNow, CreatedAt = DateTime.UtcNow,
                Status = "Waiting", QueuePosition = checked(max + 1), Note = dto.Note?.Trim()
            };
            _context.Reservations.Add(reservation);
            await _context.SaveChangesAsync();
            await _queue.ProcessAsync(dto.BookId);
            await LoadDisplayReferencesAsync(reservation);
            await transaction.CommitAsync();
            return MapToResponseDto(reservation);
        }

        public async Task<ReservationResponseDto> UpdateAsync(Guid id, ReservationUpdateDto dto)
        {
            if (dto.Status != null || dto.QueuePosition.HasValue || dto.ExpiredDate.HasValue)
                throw new ArgumentException("Only notes can be edited. Use cancel or checkout to change reservation state.");
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _queue.LockAsync();
            var reservation = await _context.Reservations.SingleOrDefaultAsync(r => r.Id == id && r.DeletedAt == null)
                ?? throw new KeyNotFoundException("Reservation not found.");
            if (dto.Note != null) reservation.Note = dto.Note.Trim();
            reservation.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            await LoadDisplayReferencesAsync(reservation);
            await transaction.CommitAsync();
            return MapToResponseDto(reservation);
        }

        public async Task<ReservationResponseDto> CancelAsync(Guid id, Guid? ownerId = null)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _queue.LockAsync();
            var reservation = await _context.Reservations.SingleOrDefaultAsync(r => r.Id == id && r.DeletedAt == null)
                ?? throw new KeyNotFoundException("Reservation not found.");
            if (ownerId.HasValue && reservation.UserId != ownerId.Value)
                throw new KeyNotFoundException("Reservation not found.");
            await _queue.ProcessAsync(reservation.BookId);
            if (reservation.Status is not ("Waiting" or "ReadyForPickup"))
                throw new InvalidOperationException("Only active reservations can be cancelled.");
            await _queue.ReleaseAsync(reservation, "Cancelled");
            await _context.SaveChangesAsync();
            await _queue.ProcessAsync(reservation.BookId);
            await LoadDisplayReferencesAsync(reservation);
            await transaction.CommitAsync();
            return MapToResponseDto(reservation);
        }

        // Preserve history and release any held copy through the same cancellation flow.
        public async Task DeleteAsync(Guid id) => await CancelAsync(id);

        private async Task LoadDisplayReferencesAsync(Reservation reservation)
        {
            await _context.Entry(reservation).Reference(r => r.Book).LoadAsync();
            if (reservation.BookCopyId.HasValue)
                await _context.Entry(reservation).Reference(r => r.BookCopy).LoadAsync();
        }

        private static ReservationResponseDto MapToResponseDto(Reservation r)
        {
            return new ReservationResponseDto
            {
                Id = r.Id,
                BookCopyId = r.BookCopyId,
                BookTitle = r.Book?.Title,
                CoverImageUrl = r.Book?.CoverImageUrl,
                CopyCode = r.BookCopy?.CopyCode,
                PickupExpiresAt = r.PickupExpiresAt,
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
