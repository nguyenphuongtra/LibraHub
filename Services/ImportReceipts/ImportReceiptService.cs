using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.ImportReceipts;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class ImportReceiptService : IImportReceiptService
    {
        private readonly IImportReceiptRepository _repository;
        private readonly ISupplierRepository _supplierRepository;
        private readonly IUserRepository _userRepository;

        public ImportReceiptService(
            IImportReceiptRepository repository,
            ISupplierRepository supplierRepository,
            IUserRepository userRepository)
        {
            _repository = repository;
            _supplierRepository = supplierRepository;
            _userRepository = userRepository;
        }

        public async Task<List<ImportReceiptResponseDto>> GetAllAsync()
        {
            var receipts = await _repository.GetAllAsync();
            return receipts.Select(ToDto).ToList();
        }

        public async Task<ImportReceiptResponseDto> GetByIdAsync(Guid id)
        {
            var receipt = await _repository.GetByIdAsync(id);
            if (receipt == null)
            {
                throw new KeyNotFoundException($"Import receipt with Id = {id} was not found.");
            }

            return ToDto(receipt);
        }

        public async Task<ImportReceiptResponseDto> CreateAsync(ImportReceiptCreateDto dto)
        {
            if (await _supplierRepository.GetByIdAsync(dto.SupplierId) == null)
            {
                throw new KeyNotFoundException($"Supplier with Id = {dto.SupplierId} was not found.");
            }

            if (await _userRepository.GetByIdAsync(dto.CreatedBy) == null)
            {
                throw new KeyNotFoundException($"User with Id = {dto.CreatedBy} was not found.");
            }

            var codeExists = await _repository.ExistsByReceiptCodeAsync(dto.ReceiptCode);
            if (codeExists)
            {
                throw new InvalidOperationException($"An import receipt with the code '{dto.ReceiptCode}' already exists.");
            }

            var receipt = new ImportReceipt
            {
                Id = Guid.NewGuid(),
                SupplierId = dto.SupplierId,
                ReceiptCode = dto.ReceiptCode,
                ImportDate = dto.ImportDate,
                CreatedBy = dto.CreatedBy,
                TotalAmount = dto.TotalAmount,
                Note = dto.Note,
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(receipt);

            var created = await _repository.GetByIdAsync(receipt.Id);
            return ToDto(created!);
        }

        public async Task<ImportReceiptResponseDto> UpdateAsync(Guid id, ImportReceiptUpdateDto dto)
        {
            var receipt = await _repository.GetByIdAsync(id);
            if (receipt == null)
            {
                throw new KeyNotFoundException($"Import receipt with Id = {id} was not found.");
            }

            if (await _supplierRepository.GetByIdAsync(dto.SupplierId) == null)
            {
                throw new KeyNotFoundException($"Supplier with Id = {dto.SupplierId} was not found.");
            }

            receipt.SupplierId = dto.SupplierId;
            receipt.ReceiptCode = dto.ReceiptCode;
            receipt.ImportDate = dto.ImportDate;
            receipt.TotalAmount = dto.TotalAmount;
            receipt.Note = dto.Note;

            await _repository.UpdateAsync(receipt);

            var updated = await _repository.GetByIdAsync(id);
            return ToDto(updated!);
        }

        public async Task DeleteAsync(Guid id)
        {
            var receipt = await _repository.GetByIdAsync(id);
            if (receipt == null)
            {
                throw new KeyNotFoundException($"Import receipt with Id = {id} was not found.");
            }

            await _repository.SoftDeleteAsync(receipt);
        }

        private static ImportReceiptResponseDto ToDto(ImportReceipt r) => new()
        {
            Id = r.Id,
            SupplierId = r.SupplierId,
            SupplierName = r.Supplier?.Name,
            ReceiptCode = r.ReceiptCode,
            ImportDate = r.ImportDate,
            CreatedBy = r.CreatedBy,
            CreatedByName = r.CreatedByUser?.FullName,
            TotalAmount = r.TotalAmount,
            Note = r.Note,
            CreatedAt = r.CreatedAt,
            UpdatedAt = r.UpdatedAt
        };
    }
}
