using System;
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

        public BookCopiesService(IBookCopiesRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<BookCopyResponseDto>> GetAllAsync(Guid? bookId = null)
        {
            var entities = await _repository.GetAllAsync(bookId);
            return entities.Select(MapToResponseDto);
        }

        public async Task<BookCopyResponseDto?> GetByIdAsync(Guid id)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null) return null;
            return MapToResponseDto(entity);
        }

        public async Task<BookCopyResponseDto> CreateAsync(BookCopyCreateDto dto)
        {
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

            return MapToResponseDto(entity);
        }

        public async Task<BookCopyResponseDto> UpdateAsync(Guid id, BookCopyUpdateDto dto)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
                throw new KeyNotFoundException("Book copy not found.");

            if (dto.CopyCode != null) entity.CopyCode = dto.CopyCode.Trim();
            if (dto.LocationId.HasValue) entity.LocationId = dto.LocationId.Value;
            if (dto.Status != null) entity.Status = dto.Status.Trim();
            if (dto.Condition != null) entity.Condition = dto.Condition.Trim();
            if (dto.Price.HasValue) entity.Price = dto.Price.Value;

            entity.UpdatedAt = DateTime.UtcNow;

            await _repository.UpdateAsync(entity);
            await _repository.SaveChangesAsync();

            return MapToResponseDto(entity);
        }

        public async Task DeleteAsync(Guid id)
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
                throw new KeyNotFoundException("Book copy not found.");

            entity.DeletedAt = DateTime.UtcNow;
            await _repository.UpdateAsync(entity);
            await _repository.SaveChangesAsync();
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
