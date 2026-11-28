using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Publishers;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services
{
    public class PublisherService : IPublisherService
    {
        private readonly IPublisherRepository _publisherRepository;
        private readonly ApplicationDbContext _context;

        public PublisherService(IPublisherRepository publisherRepository, ApplicationDbContext context)
        {
            _publisherRepository = publisherRepository;
            _context = context;
        }

        public async Task<IEnumerable<PublisherResponseDto>> GetAllAsync(string? keyword = null)
        {
            var publishers = await _publisherRepository.GetAllAsync(keyword);
            return publishers.Select(p => MapToResponseDto(p));
        }

        public async Task<PublisherResponseDto?> GetByIdAsync(Guid id)
        {
            var publisher = await _publisherRepository.GetByIdAsync(id);
            if (publisher == null) return null;

            return MapToResponseDto(publisher);
        }

        public async Task<PublisherResponseDto> CreateAsync(PublisherCreateDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Publisher name is required.");

            var existing = await _publisherRepository.GetByNameAsync(dto.Name.Trim());
            if (existing != null)
                throw new InvalidOperationException($"Publisher '{dto.Name}' already exists.");

            var publisher = new Publisher
            {
                Id = Guid.NewGuid(),
                Name = dto.Name.Trim(),
                Address = dto.Address?.Trim(),
                Phone = dto.Phone?.Trim(),
                Email = dto.Email?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            await _publisherRepository.AddAsync(publisher);
            await _publisherRepository.SaveChangesAsync();

            return MapToResponseDto(publisher);
        }

        public async Task<PublisherResponseDto> UpdateAsync(Guid id, PublisherUpdateDto dto)
        {
            var publisher = await _publisherRepository.GetByIdAsync(id);
            if (publisher == null)
                throw new KeyNotFoundException($"Publisher with ID {id} not found.");

            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Publisher name is required.");

            var duplicate = await _publisherRepository.GetByNameAsync(dto.Name.Trim());
            if (duplicate != null && duplicate.Id != id)
                throw new InvalidOperationException($"Publisher '{dto.Name}' already exists.");

            publisher.Name = dto.Name.Trim();
            publisher.Address = dto.Address?.Trim();
            publisher.Phone = dto.Phone?.Trim();
            publisher.Email = dto.Email?.Trim();
            publisher.UpdatedAt = DateTime.UtcNow;

            await _publisherRepository.UpdateAsync(publisher);
            await _publisherRepository.SaveChangesAsync();

            return MapToResponseDto(publisher);
        }

        public async Task DeleteAsync(Guid id)
        {
            var publisher = await _publisherRepository.GetByIdAsync(id);
            if (publisher == null)
                throw new KeyNotFoundException($"Publisher with ID {id} not found.");

            if (await _context.Books.AnyAsync(book => book.PublisherId == id && book.DeletedAt == null))
                throw new InvalidOperationException("Cannot deactivate a publisher linked to an active book. Reassign those books first.");

            publisher.DeletedAt = DateTime.UtcNow;

            await _publisherRepository.UpdateAsync(publisher);
            await _publisherRepository.SaveChangesAsync();
        }

        private static PublisherResponseDto MapToResponseDto(Publisher p)
        {
            return new PublisherResponseDto
            {
                Id = p.Id,
                Name = p.Name,
                Address = p.Address,
                Phone = p.Phone,
                Email = p.Email,
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt
            };
        }
    }
}
