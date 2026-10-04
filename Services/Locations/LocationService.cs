using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Locations;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class LocationService : ILocationService
    {
        private readonly ILocationRepository _repository;

        public LocationService(ILocationRepository repository)
        {
            _repository = repository;
        }

        public async Task<List<LocationResponseDto>> GetAllAsync()
        {
            var locations = await _repository.GetAllAsync();
            return locations.Select(ToDto).ToList();
        }

        public async Task<LocationResponseDto> GetByIdAsync(Guid id)
        {
            var location = await _repository.GetByIdAsync(id);
            if (location == null)
            {
                throw new KeyNotFoundException($"Location with Id = {id} was not found.");
            }

            return ToDto(location);
        }

        public async Task<LocationResponseDto> CreateAsync(LocationCreateDto dto)
        {
            var codeExists = await _repository.ExistsByCodeAsync(dto.Code);
            if (codeExists)
            {
                throw new InvalidOperationException($"A location with the code '{dto.Code}' already exists.");
            }

            var location = new Location
            {
                Id = Guid.NewGuid(),
                Code = dto.Code,
                Description = dto.Description,
                Status = true,
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(location);
            return ToDto(location);
        }

        public async Task<LocationResponseDto> UpdateAsync(Guid id, LocationUpdateDto dto)
        {
            var location = await _repository.GetByIdAsync(id);
            if (location == null)
            {
                throw new KeyNotFoundException($"Location with Id = {id} was not found.");
            }

            location.Code = dto.Code;
            location.Description = dto.Description;
            location.Status = dto.Status;

            await _repository.UpdateAsync(location);
            return ToDto(location);
        }

        public async Task DeleteAsync(Guid id)
        {
            var location = await _repository.GetByIdAsync(id);
            if (location == null)
            {
                throw new KeyNotFoundException($"Location with Id = {id} was not found.");
            }

            await _repository.SoftDeleteAsync(location);
        }

        private static LocationResponseDto ToDto(Location l) => new()
        {
            Id = l.Id,
            Code = l.Code,
            Description = l.Description,
            Status = l.Status,
            CreatedAt = l.CreatedAt,
            UpdatedAt = l.UpdatedAt
        };
    }
}
