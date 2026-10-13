using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Suppliers;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class SupplierService : ISupplierService
    {
        private readonly ISupplierRepository _repository;

        public SupplierService(ISupplierRepository repository)
        {
            _repository = repository;
        }

        public async Task<List<SupplierResponseDto>> GetAllAsync()
        {
            var suppliers = await _repository.GetAllAsync();
            return suppliers.Select(ToDto).ToList();
        }

        public async Task<SupplierResponseDto> GetByIdAsync(Guid id)
        {
            var supplier = await _repository.GetByIdAsync(id);
            if (supplier == null)
            {
                throw new KeyNotFoundException($"Supplier with Id = {id} was not found.");
            }

            return ToDto(supplier);
        }

        public async Task<SupplierResponseDto> CreateAsync(SupplierCreateDto dto)
        {
            var nameExists = await _repository.ExistsByNameAsync(dto.Name);
            if (nameExists)
            {
                throw new InvalidOperationException($"A supplier with the name '{dto.Name}' already exists.");
            }

            var supplier = new Supplier
            {
                Id = Guid.NewGuid(),
                Name = dto.Name,
                ContactPerson = dto.ContactPerson,
                Phone = dto.Phone,
                Email = dto.Email,
                Address = dto.Address,
                Status = true,
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(supplier);
            return ToDto(supplier);
        }

        public async Task<SupplierResponseDto> UpdateAsync(Guid id, SupplierUpdateDto dto)
        {
            var supplier = await _repository.GetByIdAsync(id);
            if (supplier == null)
            {
                throw new KeyNotFoundException($"Supplier with Id = {id} was not found.");
            }

            supplier.Name = dto.Name;
            supplier.ContactPerson = dto.ContactPerson;
            supplier.Phone = dto.Phone;
            supplier.Email = dto.Email;
            supplier.Address = dto.Address;
            supplier.Status = dto.Status;

            await _repository.UpdateAsync(supplier);
            return ToDto(supplier);
        }

        public async Task DeleteAsync(Guid id)
        {
            var supplier = await _repository.GetByIdAsync(id);
            if (supplier == null)
            {
                throw new KeyNotFoundException($"Supplier with Id = {id} was not found.");
            }

            await _repository.SoftDeleteAsync(supplier);
        }

        private static SupplierResponseDto ToDto(Supplier s) => new()
        {
            Id = s.Id,
            Name = s.Name,
            ContactPerson = s.ContactPerson,
            Phone = s.Phone,
            Email = s.Email,
            Address = s.Address,
            Status = s.Status,
            CreatedAt = s.CreatedAt,
            UpdatedAt = s.UpdatedAt
        };
    }
}
