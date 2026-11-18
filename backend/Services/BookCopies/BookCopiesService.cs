using System;
using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.BookCopies;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class BookCopiesService : IBookCopiesService
    {
        private readonly IBookCopiesRepository _repository;
        private readonly ApplicationDbContext _context;

        private readonly ReservationQueue _queue;

        public BookCopiesService(IBookCopiesRepository repository, ApplicationDbContext context, ReservationQueue queue)
        {
            _queue = queue;
            _repository = repository;
            _context = context;
        }

        public async Task<(IEnumerable<BookCopyResponseDto> Items, int Total)> GetAllAsync(Guid? bookId = null, int page = 1, int pageSize = 20)
        {
            var (entities, total) = await _repository.GetAllAsync(bookId, page, pageSize);
            return (entities.Select(MapToResponseDto), total);
        }

        public async Task<BookCopyResponseDto?> GetByIdAsync(Guid id)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null) return null;
            return MapToResponseDto(entity);
        }

        public async Task<BookCopyResponseDto> CreateAsync(BookCopyCreateDto dto)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _queue.LockAsync();
            if (string.Equals(dto.Status?.Trim(), "Borrowed", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(dto.Status?.Trim(), "Reserved", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Borrowed and Reserved states are managed by checkout and reservations.");
            var entity = new BookCopies
            {
                Id = Guid.NewGuid(),
                BookId = dto.BookId,
                ImportDetailId = dto.ImportDetailId,
                CopyCode = dto.CopyCode?.Trim(),
                LocationId = dto.LocationId,
                Status = dto.Status?.Trim() ?? "Available",
                Condition = dto.Condition?.Trim() ?? "New",
                AcquisitionDate = dto.AcquisitionDate,
                Price = dto.Price,
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(entity);
            await _repository.SaveChangesAsync();
            await _queue.ProcessAsync(entity.BookId);
            await transaction.CommitAsync();

            return MapToResponseDto(entity);
        }

        public async Task<BookCopyResponseDto> UpdateAsync(Guid id, BookCopyUpdateDto dto)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _queue.LockAsync();
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
                throw new KeyNotFoundException("Book copy not found.");

            if (entity.Status is "Borrowed" or "Reserved" || await _context.BorrowingDetails.AnyAsync(d => d.BookCopyId == id && d.ReturnDate == null))
                throw new InvalidOperationException("Return or release this copy before editing it.");
            if (string.Equals(dto.Status?.Trim(), "Borrowed", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(dto.Status?.Trim(), "Reserved", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Borrowed and Reserved states are managed by checkout and reservations.");
            if (dto.CopyCode != null) entity.CopyCode = dto.CopyCode.Trim();
            if (dto.LocationId.HasValue) entity.LocationId = dto.LocationId.Value;
            if (dto.Status != null) entity.Status = dto.Status.Trim();
            if (dto.Condition != null) entity.Condition = dto.Condition.Trim();
            if (dto.Price.HasValue) entity.Price = dto.Price.Value;

            entity.UpdatedAt = DateTime.UtcNow;

            await _repository.UpdateAsync(entity);
            await _repository.SaveChangesAsync();
            await _queue.ProcessAsync(entity.BookId);
            await transaction.CommitAsync();

            return MapToResponseDto(entity);
        }

        public async Task DeleteAsync(Guid id)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _queue.LockAsync();
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
                throw new KeyNotFoundException("Book copy not found.");

            if (entity.Status is "Borrowed" or "Reserved" || await _context.BorrowingDetails.AnyAsync(d => d.BookCopyId == id && d.ReturnDate == null))
                throw new InvalidOperationException("Cannot delete a borrowed or reserved copy.");
            entity.DeletedAt = DateTime.UtcNow;
            await _repository.UpdateAsync(entity);
            await _repository.SaveChangesAsync();
            await _queue.ProcessAsync(entity.BookId);
            await transaction.CommitAsync();
        }

        private static BookCopyResponseDto MapToResponseDto(BookCopies b)
        {
            return new BookCopyResponseDto
            {
                Id = b.Id,
                BookId = b.BookId,
                ImportDetailId = b.ImportDetailId,
                CopyCode = b.CopyCode,
                LocationId = b.LocationId,
                Status = b.Status,
                Condition = b.Condition,
                AcquisitionDate = b.AcquisitionDate,
                Price = b.Price,
                CreatedAt = b.CreatedAt,
                UpdatedAt = b.UpdatedAt
            };
        }
    }
}
