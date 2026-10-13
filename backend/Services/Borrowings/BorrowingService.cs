using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Borrowings;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class BorrowingService : IBorrowingService
    {
        private readonly IBorrowingRepository _repository;

        public BorrowingService(IBorrowingRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<BorrowingResponseDto>> GetAllAsync(Guid? userId = null)
        {
            var entities = await _repository.GetAllAsync(userId);
            return entities.Select(MapToResponseDto);
        }

        public async Task<BorrowingResponseDto?> GetByIdAsync(Guid id)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null) return null;
            return MapToResponseDto(entity);
        }

        public async Task<BorrowingResponseDto> CreateAsync(BorrowingCreateDto dto)
        {
            var entity = new Borrowing
            {
                Id = Guid.NewGuid(),
                UserId = dto.UserId,
                LibrarianId = dto.LibrarianId,
                BorrowDate = DateTime.UtcNow,
                DueDate = dto.DueDate,
                Status = "Borrowed",
                Note = dto.Note?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(entity);
            await _repository.SaveChangesAsync();

            return MapToResponseDto(entity);
        }

        public async Task<BorrowingResponseDto> UpdateAsync(Guid id, BorrowingUpdateDto dto)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
                throw new KeyNotFoundException("Borrowing record not found.");

            if (dto.DueDate.HasValue) entity.DueDate = dto.DueDate.Value;
            if (dto.ReturnDate.HasValue) entity.ReturnDate = dto.ReturnDate.Value;
            if (dto.Status != null) entity.Status = dto.Status.Trim();
            if (dto.Note != null) entity.Note = dto.Note.Trim();

            entity.UpdatedAt = DateTime.UtcNow;

            await _repository.UpdateAsync(entity);
            await _repository.SaveChangesAsync();

            return MapToResponseDto(entity);
        }

        public async Task DeleteAsync(Guid id)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
                throw new KeyNotFoundException("Borrowing record not found.");

            entity.DeletedAt = DateTime.UtcNow;
            await _repository.UpdateAsync(entity);
            await _repository.SaveChangesAsync();
        }

        private static BorrowingResponseDto MapToResponseDto(Borrowing b)
        {
            return new BorrowingResponseDto
            {
                Id = b.Id,
                UserId = b.UserId,
                LibrarianId = b.LibrarianId,
                BorrowDate = b.BorrowDate,
                DueDate = b.DueDate,
                ReturnDate = b.ReturnDate,
                Status = b.Status,
                Note = b.Note,
                CreatedAt = b.CreatedAt,
                UpdatedAt = b.UpdatedAt
            };
        }
    }
}
