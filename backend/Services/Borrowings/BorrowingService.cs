using System.Data;
using LibraryManagementSystem_BE.Services.Finance;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Borrowings;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services;

public class BorrowingService : IBorrowingService
{
    private readonly IBorrowingRepository _repository;
    private readonly ApplicationDbContext _context;
    private readonly PolicyService _policyService;
    private readonly FinanceService _financeService;
    public BorrowingService(IBorrowingRepository repository, ApplicationDbContext context, PolicyService policyService, FinanceService financeService)
    {
        _repository = repository;
        _context = context;
        _policyService = policyService;
        _financeService = financeService;
    }

    public async Task<(IEnumerable<BorrowingResponseDto> Items, int Total)> GetAllAsync(Guid? userId = null, int page = 1, int pageSize = 20)
    {
        var (items, total) = await _repository.GetAllAsync(userId, page, pageSize);
        return (items.Select(Map), total);
    }

    public async Task<BorrowingResponseDto?> GetByIdAsync(Guid id)
    {
        var entity = await _repository.GetByIdAsync(id);
        return entity == null ? null : Map(entity);
    }

    private async Task ValidateLibrarian(Guid id)
    {
        if (!await _context.Users.AnyAsync(u => u.Id == id && u.DeletedAt == null &&
            u.Status == UserStatus.Active && u.Role != null && u.Role.DeletedAt == null &&
            (u.Role.Name == "Admin" || u.Role.Name == "Librarian")))
            throw new ArgumentException("An active librarian or administrator is required.");
    }

    public async Task<BorrowingResponseDto> CreateAsync(BorrowingCreateDto dto)
    {
        if (dto.BookCopyIds == null || dto.BookCopyIds.Count == 0 || dto.BookCopyIds.Contains(Guid.Empty) ||
            dto.BookCopyIds.Distinct().Count() != dto.BookCopyIds.Count)
            throw new ArgumentException("Provide a non-empty list of distinct book copy IDs.");

        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        await ValidateLibrarian(dto.LibrarianId);
        if (!await _context.Users.AnyAsync(u => u.Id == dto.UserId && u.DeletedAt == null && u.Status == UserStatus.Active))
            throw new ArgumentException("Borrower does not exist or is inactive.");
        var (membershipId, dueDate) = await _policyService.CheckBorrowing(dto.UserId, dto.BookCopyIds.Count, dto.DueDate);
        var copies = await _context.BookCopies.Where(c => dto.BookCopyIds.Contains(c.Id))
            .Include(c => c.Book).OrderBy(c => c.Id).ToListAsync();
        if (copies.Count != dto.BookCopyIds.Count)
            throw new KeyNotFoundException("One or more book copies were not found.");
        if (copies.Any(c => c.DeletedAt != null || c.Status != "Available" || c.Condition == "Damaged" ||
            c.Book == null || c.Book.DeletedAt != null || c.Book.Status != "Active") ||
            await _context.BorrowingDetails.AnyAsync(d => dto.BookCopyIds.Contains(d.BookCopyId) && d.ReturnDate == null))
            throw new InvalidOperationException("One or more book copies are unavailable.");

        var now = DateTime.UtcNow;
        var borrowing = new Borrowing
        {
            Id = Guid.NewGuid(),
            UserId = dto.UserId,
            LibrarianId = dto.LibrarianId,
            BorrowDate = now,
            MembershipId = membershipId,
            DueDate = dueDate,
            Status = "Borrowed",
            Note = dto.Note?.Trim(),
            CreatedAt = now
        };
        foreach (var copy in copies)
        {
            borrowing.Details.Add(new BorrowingDetail
            {
                Id = Guid.NewGuid(),
                BookCopyId = copy.Id,
                BookCopy = copy,
                DueDate = dueDate,
                ConditionOnBorrow = copy.Condition
            });
            copy.Status = "Borrowed";
            copy.UpdatedAt = now;
        }
        _context.Borrowings.Add(borrowing);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
        return Map(borrowing);
    }

    public async Task<BorrowingResponseDto> ReturnAsync(Guid id, Guid bookCopyId, Guid librarianId, BorrowingReturnDto dto)
    {
        if (dto.Condition is not ("New" or "Good" or "Worn" or "Damaged" or "Lost"))
            throw new ArgumentException("Invalid return condition.");
        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        await ValidateLibrarian(librarianId);
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        var detail = borrowing.Details.SingleOrDefault(d => d.BookCopyId == bookCopyId)
            ?? throw new KeyNotFoundException("Book copy does not belong to this borrowing.");
        if (detail.ReturnDate != null)
            throw new InvalidOperationException("This book copy has already been returned.");
        if (detail.BookCopy.DeletedAt != null || detail.BookCopy.Status != "Borrowed")
            throw new InvalidOperationException("Book copy state is inconsistent; reconcile it before returning.");
        var now = DateTime.UtcNow;
        detail.ReturnDate = now;
        detail.ReturnedBy = librarianId;
        detail.ConditionOnReturn = dto.Condition;
        detail.ReturnNote = dto.Note?.Trim();
        detail.BookCopy.Condition = dto.Condition;
        detail.BookCopy.Status = dto.Condition is "Damaged" or "Lost" ? dto.Condition : "Available";
        detail.BookCopy.UpdatedAt = now;
        var membershipId = borrowing.MembershipId ?? await _context.Users.Where(x => x.Id == borrowing.UserId).Select(x => x.MembershipId).SingleAsync();
        await _financeService.AssessReturn(detail, membershipId, now);
        borrowing.Status = borrowing.Details.All(d => d.ReturnDate != null) ? "Returned" : "PartiallyReturned";
        borrowing.ReturnDate = borrowing.Status == "Returned" ? now : null;
        borrowing.UpdatedAt = now;
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
        return Map(borrowing);
    }

    public async Task<BorrowingResponseDto> RequestRenewalAsync(Guid id, Guid requesterId, bool isMember, BorrowingRenewRequestDto? dto)
    {
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        if (isMember && borrowing.UserId != requesterId)
            throw new UnauthorizedAccessException("You can only request renewal for your own borrowings.");

        if (borrowing.Status == "Returned" || borrowing.ReturnDate != null ||
            (borrowing.Details.Count > 0 && borrowing.Details.All(d => d.ReturnDate != null)))
            throw new InvalidOperationException("Cannot request renewal for a returned borrowing.");

        if (dto?.BookCopyId is Guid copyId && copyId != Guid.Empty)
        {
            var detail = borrowing.Details.SingleOrDefault(d => d.BookCopyId == copyId)
                ?? throw new KeyNotFoundException("Book copy does not belong to this borrowing.");
            if (detail.ReturnDate != null)
                throw new InvalidOperationException("This book copy has already been returned.");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (borrowing.Status == "Overdue" ||
            (borrowing.DueDate.HasValue && borrowing.DueDate.Value < today) ||
            borrowing.Details.Any(d => d.ReturnDate == null && d.DueDate < today))
            throw new InvalidOperationException("Overdue borrowings cannot be renewed.");

        const string marker = "[YÊU CẦU GIA HẠN]";
        if (!string.IsNullOrWhiteSpace(borrowing.Note) &&
            borrowing.Note.Contains(marker, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Yêu cầu gia hạn cho phiếu mượn này đã được gửi và đang chờ thủ thư phê duyệt.");

        var now = DateTime.UtcNow;
        var customNote = string.IsNullOrWhiteSpace(dto?.Note)
            ? "Đang chờ thủ thư phê duyệt."
            : dto.Note.Trim();
        var requestEntry = $"{marker} {customNote}";
        var combinedNote = string.IsNullOrWhiteSpace(borrowing.Note)
            ? requestEntry
            : $"{borrowing.Note.Trim()} | {requestEntry}";
        borrowing.Note = combinedNote.Length > 500 ? combinedNote[..500] : combinedNote;
        borrowing.UpdatedAt = now;

        if (await _context.Users.AnyAsync(u => u.Id == borrowing.LibrarianId && u.DeletedAt == null))
        {
            _context.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = borrowing.LibrarianId,
                Type = "RenewRequest",
                Title = "Yêu cầu gia hạn sách",
                Content = $"Bạn đọc gửi yêu cầu gia hạn cho phiếu mượn #{borrowing.Id.ToString()[..8].ToUpper()}.",
                IsRead = false,
                CreatedAt = now
            });
        }

        await _context.SaveChangesAsync();
        return Map(borrowing);
    }

    public async Task<BorrowingResponseDto> UpdateAsync(Guid id, BorrowingUpdateDto dto)
    {
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        if (dto.Status != null || dto.ReturnDate.HasValue || dto.DueDate.HasValue)
            throw new ArgumentException("Only notes can be edited. Use the return endpoint to return copies; renewal is not supported by this endpoint.");
        if (dto.Note != null) borrowing.Note = dto.Note.Trim();
        borrowing.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Map(borrowing);
    }

    public async Task DeleteAsync(Guid id)
    {
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        if (borrowing.Details.Count != 0)
            throw new InvalidOperationException("Borrowings with book copy history cannot be deleted.");
        // Legacy records without details cannot represent a managed checkout.
        borrowing.DeletedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    private static BorrowingResponseDto Map(Borrowing b) => new()
    {
        Id = b.Id,
        MembershipId = b.MembershipId,
        UserId = b.UserId,
        LibrarianId = b.LibrarianId,
        BorrowDate = b.BorrowDate,
        DueDate = b.DueDate,
        ReturnDate = b.ReturnDate,
        Status = b.Status,
        Note = b.Note,
        CreatedAt = b.CreatedAt,
        UpdatedAt = b.UpdatedAt,
        Details = b.Details.Select(d => new BorrowingDetailResponseDto
        {
            Id = d.Id,
            BookCopyId = d.BookCopyId,
            BookId = d.BookCopy.BookId,
            CopyCode = d.BookCopy.CopyCode,
            DueDate = d.DueDate,
            ReturnDate = d.ReturnDate,
            ReturnedBy = d.ReturnedBy,
            ConditionOnBorrow = d.ConditionOnBorrow,
            ConditionOnReturn = d.ConditionOnReturn,
            ReturnNote = d.ReturnNote
        }).ToList()
    };
}
