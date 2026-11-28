using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.ImportDetails;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services
{
    public class ImportDetailService : IImportDetailService
    {
        private const decimal MaxTotalPrice = 9999999999.99m;

        private readonly IImportDetailRepository _repository;
        private readonly IImportReceiptRepository _importReceiptRepository;
        private readonly IBookRepository _bookRepository;
        private readonly ApplicationDbContext _context;

        public ImportDetailService(
            IImportDetailRepository repository,
            IImportReceiptRepository importReceiptRepository,
            IBookRepository bookRepository,
            ApplicationDbContext context)
        {
            _repository = repository;
            _importReceiptRepository = importReceiptRepository;
            _bookRepository = bookRepository;
            _context = context;
        }

        public async Task<List<ImportDetailResponseDto>> GetAllAsync(Guid? importReceiptId = null)
        {
            var details = await _repository.GetAllAsync(importReceiptId);
            return details.Select(ToDto).ToList();
        }

        public async Task<ImportDetailResponseDto> GetByIdAsync(Guid id)
        {
            var detail = await _repository.GetByIdAsync(id);
            if (detail == null)
            {
                throw new KeyNotFoundException($"Import detail with Id = {id} was not found.");
            }

            return ToDto(detail);
        }

        public async Task<ImportDetailResponseDto> CreateAsync(ImportDetailCreateDto dto)
        {
            if (await _importReceiptRepository.GetByIdAsync(dto.ImportReceiptId) == null)
            {
                throw new KeyNotFoundException($"Import receipt with Id = {dto.ImportReceiptId} was not found.");
            }
            if (!await _context.ImportReceipts.AnyAsync(r => r.Id == dto.ImportReceiptId && r.Status == "Draft"))
                throw new InvalidOperationException("Import details can only be added to draft receipts.");

            if (await _bookRepository.GetByIdAsync(dto.BookId) == null)
            {
                throw new KeyNotFoundException($"Book with Id = {dto.BookId} was not found.");
            }

            var detail = new ImportDetail
            {
                Id = Guid.NewGuid(),
                ImportReceiptId = dto.ImportReceiptId,
                BookId = dto.BookId,
                Quantity = dto.Quantity,
                UnitPrice = dto.UnitPrice,
                TotalPrice = CalculateTotalPrice(dto.Quantity, dto.UnitPrice),
                CreatedAt = DateTime.UtcNow
            };

            await _repository.AddAsync(detail);

            var created = await _repository.GetByIdAsync(detail.Id);
            return ToDto(created!);
        }

        public async Task<ImportDetailResponseDto> UpdateAsync(Guid id, ImportDetailUpdateDto dto)
        {
            var detail = await _repository.GetByIdAsync(id);
            if (detail == null)
            {
                throw new KeyNotFoundException($"Import detail with Id = {id} was not found.");
            }
            if (detail.ImportReceipt?.Status != "Draft") throw new InvalidOperationException("Only details on draft receipts can be edited.");

            if (await _bookRepository.GetByIdAsync(dto.BookId) == null)
            {
                throw new KeyNotFoundException($"Book with Id = {dto.BookId} was not found.");
            }

            detail.BookId = dto.BookId;
            detail.Quantity = dto.Quantity;
            detail.UnitPrice = dto.UnitPrice;
            detail.TotalPrice = CalculateTotalPrice(dto.Quantity, dto.UnitPrice);

            await _repository.UpdateAsync(detail);

            var updated = await _repository.GetByIdAsync(id);
            return ToDto(updated!);
        }

        public async Task DeleteAsync(Guid id)
        {
            var detail = await _repository.GetByIdAsync(id);
            if (detail == null)
            {
                throw new KeyNotFoundException($"Import detail with Id = {id} was not found.");
            }

            if (detail.ImportReceipt?.Status != "Draft") throw new InvalidOperationException("Only details on draft receipts can be removed.");

            await _repository.SoftDeleteAsync(detail);
        }

        private static decimal CalculateTotalPrice(int quantity, decimal unitPrice)
        {
            var total = quantity * unitPrice;
            if (total > MaxTotalPrice)
            {
                throw new ArgumentException($"Total price must not exceed {MaxTotalPrice:N2}.");
            }

            return total;
        }

        private static ImportDetailResponseDto ToDto(ImportDetail d) => new()
        {
            Id = d.Id,
            ImportReceiptId = d.ImportReceiptId,
            ReceiptCode = d.ImportReceipt?.ReceiptCode,
            BookId = d.BookId,
            BookTitle = d.Book?.Title,
            Quantity = d.Quantity,
            UnitPrice = d.UnitPrice,
            TotalPrice = d.TotalPrice,
            CreatedAt = d.CreatedAt,
            UpdatedAt = d.UpdatedAt
        };
    }
}
