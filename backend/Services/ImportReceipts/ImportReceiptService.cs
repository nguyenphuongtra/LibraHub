using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.ImportReceipts;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services
{
    public class ImportReceiptService : IImportReceiptService
    {
        private readonly IImportReceiptRepository _repository;
        private readonly ISupplierRepository _supplierRepository;
        private readonly IUserRepository _userRepository;
        private readonly ApplicationDbContext _context;

        public ImportReceiptService(
            IImportReceiptRepository repository,
            ISupplierRepository supplierRepository,
            IUserRepository userRepository,
            ApplicationDbContext context)
        {
            _repository = repository;
            _supplierRepository = supplierRepository;
            _userRepository = userRepository;
            _context = context;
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
            if (dto.TotalAmount < 0) throw new ArgumentException("Total amount cannot be negative.");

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
                Status = "Draft",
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

            if (receipt.Status != "Draft") throw new InvalidOperationException("Only draft receipts can be edited.");

            if (await _supplierRepository.GetByIdAsync(dto.SupplierId) == null)
            {
                throw new KeyNotFoundException($"Supplier with Id = {dto.SupplierId} was not found.");
            }
            if (dto.TotalAmount < 0) throw new ArgumentException("Total amount cannot be negative.");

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

            if (receipt.Status != "Draft") throw new InvalidOperationException("Only draft receipts can be canceled.");

            await _repository.SoftDeleteAsync(receipt);
        }

        public async Task<ImportReceiptResponseDto> ConfirmAsync(Guid id)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            var receipt = await _context.ImportReceipts.SingleOrDefaultAsync(item => item.Id == id && item.DeletedAt == null)
                ?? throw new KeyNotFoundException($"Import receipt with Id = {id} was not found.");
            if (receipt.Status != "Draft") throw new InvalidOperationException("Receipt is already confirmed or canceled.");
            var details = await _context.ImportDetails.Where(detail => detail.ImportReceiptId == id && detail.DeletedAt == null).ToListAsync();
            if (details.Count == 0) throw new InvalidOperationException("Add at least one import detail before confirming the receipt.");
            var bookIds = details.Select(detail => detail.BookId).Distinct().ToArray();
            var books = await _context.Books.Where(book => bookIds.Contains(book.Id) && book.DeletedAt == null).ToDictionaryAsync(book => book.Id);
            foreach (var detail in details)
            {
                if (!books.TryGetValue(detail.BookId, out var book)) throw new InvalidOperationException("An imported book is no longer active.");
                if (detail.Quantity < 1) throw new InvalidOperationException("Import quantity must be at least one.");
                for (var i = 0; i < detail.Quantity; i++)
                    _context.BookCopies.Add(new BookCopies { Id = Guid.NewGuid(), BookId = book.Id, ImportDetailId = detail.Id, CopyCode = $"{new string(book.ISBN.Where(char.IsLetterOrDigit).ToArray())}-{Guid.NewGuid():N}"[..50], Status = "Available", Condition = "New", AcquisitionDate = DateOnly.FromDateTime(receipt.ImportDate), Price = detail.UnitPrice });
            }
            receipt.TotalAmount = details.Sum(detail => detail.TotalPrice);
            receipt.Status = "Confirmed";
            receipt.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            var reloaded = await _repository.GetByIdAsync(id);
            return ToDto(reloaded!);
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
            Status = r.Status,
            Note = r.Note,
            CreatedAt = r.CreatedAt,
            UpdatedAt = r.UpdatedAt
        };
    }
}
