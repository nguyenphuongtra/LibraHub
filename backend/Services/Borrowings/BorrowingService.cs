using System.Data;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Borrowings;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.Services.Finance;
using LibraryManagementSystem_BE.Repositories;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace LibraryManagementSystem_BE.Services;

public class BorrowingService : IBorrowingService
{
    private readonly IBorrowingRepository _repository;
    private readonly ApplicationDbContext _context;
    private readonly PolicyService _policyService;
    private readonly FinanceService _financeService;
    private readonly ReservationQueue _queue;
    public BorrowingService(IBorrowingRepository repository, ApplicationDbContext context, PolicyService policyService, FinanceService financeService, ReservationQueue queue)
    {
        _queue = queue;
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
        await _queue.LockAsync();
        await ValidateLibrarian(dto.LibrarianId);
        if (!await _context.Users.AnyAsync(u => u.Id == dto.UserId && u.DeletedAt == null && u.Status == UserStatus.Active))
            throw new ArgumentException("Borrower does not exist or is inactive.");
        var (membershipId, dueDate) = await _policyService.CheckBorrowing(dto.UserId, dto.BookCopyIds.Count, dto.DueDate);
        var copies = await _context.BookCopies.Where(c => dto.BookCopyIds.Contains(c.Id))
            .Include(c => c.Book).OrderBy(c => c.Id).ToListAsync();
        if (copies.Count != dto.BookCopyIds.Count)
            throw new KeyNotFoundException("One or more book copies were not found.");
        foreach (var bookId in copies.Select(c => c.BookId).Distinct().OrderBy(x => x))
            await _queue.ProcessAsync(bookId);
        var holds = await _context.Reservations.Where(r => r.DeletedAt == null && r.Status == "ReadyForPickup" &&
            r.BookCopyId.HasValue && dto.BookCopyIds.Contains(r.BookCopyId.Value)).ToListAsync();
        if (holds.Any(r => r.UserId != dto.UserId))
            throw new InvalidOperationException("A selected copy is held for another member.");
        if (copies.Any(c => c.DeletedAt != null || (c.Status != "Available" && !(c.Status == "Reserved" && holds.Any(r => r.BookCopyId == c.Id && r.UserId == dto.UserId))) || c.Condition is "Damaged" or "Lost" ||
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
        foreach (var hold in holds)
        {
            hold.Status = "Fulfilled";
            hold.QueuePosition = null;
            hold.UpdatedAt = now;
        }
        _context.Borrowings.Add(borrowing);
        await _context.SaveChangesAsync();
        await _context.Entry(borrowing).Reference(b => b.User).LoadAsync();
        await transaction.CommitAsync();
        return Map(borrowing);
    }

    public async Task<BorrowingResponseDto> ReturnAsync(Guid id, Guid bookCopyId, Guid librarianId, BorrowingReturnDto dto)
    {
        if (dto.Condition is not ("New" or "Good" or "Worn" or "Damaged" or "Lost"))
            throw new ArgumentException("Invalid return condition.");
        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        await _queue.LockAsync();
        await ValidateLibrarian(librarianId);
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        var detail = borrowing.Details.SingleOrDefault(d => d.BookCopyId == bookCopyId)
            ?? throw new KeyNotFoundException("Book copy does not belong to this borrowing.");
        if (detail.ReturnDate != null)
            throw new InvalidOperationException("This book copy has already been returned.");
        if (detail.BookCopy.DeletedAt != null || detail.BookCopy.Status != "Borrowed")
            throw new InvalidOperationException("Book copy state is inconsistent; reconcile it before returning.");
        await ExpireAbandonedVnPayIntents(detail.Id);
        if (await _context.VnPayReturnIntents.AnyAsync(intent => intent.BorrowingDetailId == detail.Id && intent.Status == "Pending"))
            throw new InvalidOperationException("A VNPay return payment is still in progress. Wait for its result or retry VNPay before collecting another payment method.");
        var now = DateTime.UtcNow;
        var pendingRenewals = await _context.RenewalRequests.Where(r => r.BorrowingDetailId == detail.Id && r.Status == "Pending").ToListAsync();
        foreach (var request in pendingRenewals)
        {
            request.Status = "Rejected";
            request.ReviewedBy = librarianId;
            request.ReviewedAt = now;
            request.RejectionReason = "The copy was returned before renewal approval.";
        }
        detail.ReturnDate = now;
        detail.ReturnedBy = librarianId;
        detail.ConditionOnReturn = dto.Condition;
        detail.ReturnNote = dto.Note?.Trim();
        detail.BookCopy.Condition = dto.Condition;
        detail.BookCopy.Status = dto.Condition is "Damaged" or "Lost" ? dto.Condition : "Available";
        detail.BookCopy.UpdatedAt = now;
        var membershipId = borrowing.MembershipId ?? await _context.Users.Where(x => x.Id == borrowing.UserId).Select(x => x.MembershipId).SingleAsync();
        await _financeService.AssessReturn(detail, membershipId, now);
        var pendingAssessment = _context.ChangeTracker.Entries<FineAssessment>()
            .Any(entry => entry.Entity.BorrowingDetailId == detail.Id && entry.Entity.Status == "Pending" && entry.State != EntityState.Deleted)
            || await _context.FineAssessments.AnyAsync(assessment => assessment.BorrowingDetailId == detail.Id && assessment.Status == "Pending");
        if (pendingAssessment)
            throw new InvalidOperationException("Cannot complete this return until an effective fine policy is configured for every charge.");

        var newlyAssessedFines = _context.ChangeTracker.Entries<Fine>()
            .Where(entry => entry.State == EntityState.Added && entry.Entity.BorrowingDetailId == detail.Id)
            .Select(entry => entry.Entity)
            .ToList();
        var payableFines = await _context.Fines.Where(fine => fine.BorrowingDetailId == detail.Id && fine.DeletedAt == null && fine.Status != "Paid" && fine.Status != "Waived").ToListAsync();
        payableFines.AddRange(newlyAssessedFines);
        payableFines = payableFines.DistinctBy(fine => fine.Id).ToList();
        var payableAmount = payableFines.Sum(fine => fine.Amount);
        if (payableAmount > 0)
        {
            PolicyService.Money(payableAmount);
            if (!dto.PaymentAmount.HasValue || dto.PaymentAmount.Value != payableAmount)
                throw new InvalidOperationException($"Collect the full return charge of {payableAmount:0.00} before completing this return.");
            if (string.IsNullOrWhiteSpace(dto.PaymentMethod) || dto.PaymentMethod is not ("Cash" or "BankTransfer" or "Card"))
                throw new ArgumentException("Select a valid payment method before completing this return.");
            if (string.IsNullOrWhiteSpace(dto.TransactionCode) || dto.TransactionCode.Length > 100 ||
                !System.Text.RegularExpressions.Regex.IsMatch(dto.TransactionCode, "^[A-Za-z0-9_-]+$"))
                throw new ArgumentException("Enter a valid payment transaction or receipt code before completing this return.");
            var transactionCodes = payableFines.Count == 1
                ? new[] { dto.TransactionCode.Trim() }
                : payableFines.Select(fine => $"{dto.TransactionCode.Trim()}-{fine.FineType}").ToArray();
            if (transactionCodes.Any(code => code.Length > 100) ||
                await _context.Payments.AnyAsync(payment => transactionCodes.Contains(payment.TransactionCode)))
                throw new InvalidOperationException("This payment transaction code has already been used.");

            foreach (var fine in payableFines)
            {
                fine.Status = "Paid";
                _context.Payments.Add(new Payment
                {
                    FineId = fine.Id,
                    Amount = fine.Amount,
                    PaymentMethod = dto.PaymentMethod,
                    TransactionCode = payableFines.Count == 1 ? dto.TransactionCode.Trim() : $"{dto.TransactionCode.Trim()}-{fine.FineType}",
                    Note = $"Collected at return of copy {detail.BookCopy.CopyCode}.",
                    Status = "Completed"
                });
            }
        }
        else if (dto.PaymentAmount.HasValue && dto.PaymentAmount.Value != 0)
        {
            throw new InvalidOperationException("No charge is due for this return; do not submit a payment amount.");
        }
        borrowing.Status = borrowing.Details.All(d => d.ReturnDate != null) ? "Returned" : "PartiallyReturned";
        borrowing.ReturnDate = borrowing.Status == "Returned" ? now : null;
        borrowing.UpdatedAt = now;
        await _context.SaveChangesAsync();
        await _queue.ProcessAsync(detail.BookCopy.BookId);
        await transaction.CommitAsync();
        return Map(borrowing);
    }

    public async Task<(Guid PaymentId, decimal Amount)> StartVnPayReturnAsync(Guid id, Guid bookCopyId, Guid librarianId, BorrowingReturnDto dto)
    {
        if (dto.Condition is not ("New" or "Good" or "Worn" or "Damaged" or "Lost")) throw new ArgumentException("Invalid return condition.");
        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        await _queue.LockAsync();
        await ValidateLibrarian(librarianId);
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        var detail = borrowing.Details.SingleOrDefault(d => d.BookCopyId == bookCopyId) ?? throw new KeyNotFoundException("Book copy does not belong to this borrowing.");
        if (detail.ReturnDate != null) throw new InvalidOperationException("This book copy has already been returned.");
        if (detail.BookCopy.DeletedAt != null || detail.BookCopy.Status != "Borrowed") throw new InvalidOperationException("Book copy state is inconsistent; reconcile it before returning.");
        await ExpireAbandonedVnPayIntents(detail.Id);
        if (await _context.VnPayReturnIntents.AnyAsync(x => x.BorrowingDetailId == detail.Id && x.Status == "Pending"))
            throw new InvalidOperationException("A VNPay return payment is already in progress for this copy.");

        var now = DateTime.UtcNow;
        var priorFailed = await _context.VnPayReturnIntents.Where(x => x.BorrowingDetailId == detail.Id && x.Status == "Failed").OrderByDescending(x => x.CreatedAt).FirstOrDefaultAsync();
        List<Fine> fines;
        if (priorFailed != null)
        {
            if (priorFailed.Condition != dto.Condition) throw new InvalidOperationException("Retry this VNPay payment with the same return condition, or contact a librarian to reconcile the return.");
            var priorFineIds = JsonSerializer.Deserialize<Guid[]>(priorFailed.FineIdsJson) ?? [];
            fines = await _context.Fines.Where(x => priorFineIds.Contains(x.Id) && x.BorrowingDetailId == detail.Id && x.DeletedAt == null && x.Status != "Paid" && x.Status != "Waived").ToListAsync();
            if (fines.Count != priorFineIds.Length) throw new InvalidOperationException("The assessed return charges changed; ask a librarian to reconcile this return.");
        }
        else
        {
            var membershipId = borrowing.MembershipId ?? await _context.Users.Where(x => x.Id == borrowing.UserId).Select(x => x.MembershipId).SingleAsync();
            detail.ConditionOnReturn = dto.Condition;
            await _financeService.AssessReturn(detail, membershipId, now);
            var pendingAssessment = _context.ChangeTracker.Entries<FineAssessment>().Any(x => x.Entity.BorrowingDetailId == detail.Id && x.Entity.Status == "Pending" && x.State != EntityState.Deleted)
                || await _context.FineAssessments.AnyAsync(x => x.BorrowingDetailId == detail.Id && x.Status == "Pending");
            if (pendingAssessment) throw new InvalidOperationException("Cannot start VNPay until an effective fine policy is configured for every charge.");
            fines = _context.ChangeTracker.Entries<Fine>().Where(x => x.State == EntityState.Added && x.Entity.BorrowingDetailId == detail.Id).Select(x => x.Entity).ToList();
        }
        var amount = fines.Sum(x => x.Amount);
        if (amount <= 0) throw new InvalidOperationException("No payment is due for this return. Complete it without VNPay.");
        PolicyService.Money(amount);
        await _context.SaveChangesAsync();
        var payment = new Payment
        {
            FineId = fines[0].Id, Amount = amount, PaymentMethod = "VNPay", TransactionCode = $"VNP-RET-{Guid.NewGuid():N}",
            Status = "Pending", Note = "VNPay return payment pending (GMT+7)."
        };
        _context.Payments.Add(payment);
        _context.VnPayReturnIntents.Add(new VnPayReturnIntent
        {
            PaymentId = payment.Id, BorrowingDetailId = detail.Id, LibrarianId = librarianId, Condition = dto.Condition, Note = dto.Note?.Trim(),
            Amount = amount, FineIdsJson = JsonSerializer.Serialize(fines.Select(x => x.Id).ToArray()), CreatedAt = now
        });
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
        return (payment.Id, amount);
    }

    private async Task ExpireAbandonedVnPayIntents(Guid borrowingDetailId)
    {
        var expiredIntents = await _context.VnPayReturnIntents.Where(x => x.BorrowingDetailId == borrowingDetailId && x.Status == "Pending" &&
            (x.CreatedAt < DateTime.UtcNow.AddMinutes(-20) || _context.Payments.Any(payment => payment.Id == x.PaymentId && payment.Note == "VNPay return payment pending."))).ToListAsync();
        foreach (var expired in expiredIntents)
        {
            expired.Status = "Failed";
            var payment = await _context.Payments.SingleOrDefaultAsync(x => x.Id == expired.PaymentId && x.Status == "Pending");
            if (payment != null) { payment.Status = "Voided"; payment.Note = "VNPay return payment expired."; }
        }
        if (expiredIntents.Count > 0) await _context.SaveChangesAsync();
    }

    public async Task<BorrowingReturnPreviewResponse> PreviewReturnAsync(Guid id, BorrowingReturnPreviewRequest request)
    {
        if (request.Items.Count == 0 || request.Items.Any(item => item.BorrowingDetailId == Guid.Empty) ||
            request.Items.Select(item => item.BorrowingDetailId).Distinct().Count() != request.Items.Count)
            throw new ArgumentException("Provide a non-empty list of distinct borrowing detail IDs.");
        if (request.Items.Any(item => item.Condition is not ("New" or "Good" or "Worn" or "Damaged" or "Lost")))
            throw new ArgumentException("Invalid return condition.");

        var borrowing = await _repository.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Borrowing record not found.");
        var details = borrowing.Details.Where(detail => request.Items.Any(item => item.BorrowingDetailId == detail.Id)).ToList();
        if (details.Count != request.Items.Count)
            throw new KeyNotFoundException("One or more borrowing details do not belong to this borrowing.");
        if (details.Any(detail => detail.ReturnDate != null))
            throw new InvalidOperationException("One or more book copies have already been returned.");

        var today = LibraryBusinessDate.Today();
        var membershipId = borrowing.MembershipId ?? await _context.Users
            .Where(user => user.Id == borrowing.UserId)
            .Select(user => user.MembershipId)
            .SingleAsync();
        var result = new BorrowingReturnPreviewResponse();
        foreach (var detail in details)
        {
            var condition = request.Items.Single(item => item.BorrowingDetailId == detail.Id).Condition;
            var overdueDays = Math.Max(0, today.DayNumber - detail.DueDate.DayNumber);
            var types = new List<string>();
            if (overdueDays > 0) types.Add("Overdue");
            if (condition is "Damaged" or "Lost") types.Add(condition);

            var itemResult = new BorrowingReturnPreviewItemResponse
            {
                BorrowingDetailId = detail.Id,
                OverdueDays = overdueDays
            };
            itemResult.HasPendingVnPay = await _context.VnPayReturnIntents.AnyAsync(intent => intent.BorrowingDetailId == detail.Id && intent.Status == "Pending" &&
                intent.CreatedAt >= DateTime.UtcNow.AddMinutes(-20) &&
                _context.Payments.Any(payment => payment.Id == intent.PaymentId && payment.Note != "VNPay return payment pending."));
            foreach (var type in types)
            {
                var existingFine = await _context.Fines.Where(fine => fine.BorrowingDetailId == detail.Id && fine.FineType == type && fine.DeletedAt == null)
                    .Select(fine => new
                    {
                        fine.Amount,
                        fine.Status,
                        PaidAmount = fine.Payments.Where(payment => payment.Status == "Completed").Sum(payment => (decimal?)payment.Amount) ?? 0m
                    }).SingleOrDefaultAsync();
                if (existingFine != null)
                {
                    var outstanding = existingFine.Status is "Paid" or "Waived" ? 0m : Math.Max(0m, existingFine.Amount - existingFine.PaidAmount);
                    if (outstanding > 0) itemResult.Charges.Add(new BorrowingReturnPreviewCharge { FineType = type, Amount = outstanding });
                    continue;
                }

                var policy = await _context.FinePolicies.SingleOrDefaultAsync(policy =>
                    policy.MembershipId == membershipId && policy.FineType == type && policy.Status && policy.DeletedAt == null &&
                    policy.EffectiveFrom <= today && (policy.EffectiveTo == null || policy.EffectiveTo >= today));
                if (policy == null)
                {
                    itemResult.RequiresManualAssessment = true;
                    continue;
                }

                var amount = policy.FixedAmount + (type == "Overdue" ? policy.AmountPerDay * overdueDays : 0);
                PolicyService.Money(amount, true);
                if (amount > 0)
                    itemResult.Charges.Add(new BorrowingReturnPreviewCharge { FineType = type, Amount = amount });
            }
            result.Items.Add(itemResult);
        }

        return result;
    }

    public async Task<BorrowingResponseDto> UpdateAsync(Guid id, BorrowingUpdateDto dto)
    {
        var borrowing = await _repository.GetByIdAsync(id) ?? throw new KeyNotFoundException("Borrowing record not found.");
        if (dto.Status != null || dto.ReturnDate.HasValue || dto.DueDate.HasValue)
            throw new ArgumentException("Only notes can be edited. Use the return endpoint to return copies; use the renewal request workflow to extend a due date.");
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
        BorrowerName = b.User?.FullName,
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
            PendingFineAssessmentIds = d.FineAssessments.Where(a => a.Status == "Pending").Select(a => a.Id).ToList(),
            Id = d.Id,
            BookCopyId = d.BookCopyId,
            BookId = d.BookCopy.BookId,
            BookTitle = d.BookCopy.Book?.Title,
            CoverImageUrl = d.BookCopy.Book?.CoverImageUrl,
            CopyCode = d.BookCopy.CopyCode,
            DueDate = d.DueDate,
            RenewalCount = d.RenewalCount,
            ReturnDate = d.ReturnDate,
            ReturnedBy = d.ReturnedBy,
            ConditionOnBorrow = d.ConditionOnBorrow,
            ConditionOnReturn = d.ConditionOnReturn,
            ReturnNote = d.ReturnNote
        }).ToList()
    };
}
