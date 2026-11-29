
using System.Data;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace LibraryManagementSystem_BE.Services.Finance;

public class FinanceService(ApplicationDbContext db, LibraryManagementSystem_BE.Services.ReservationQueue queue)
{
    public IQueryable<Fine> FineQuery(Guid? userId = null)
    {
        return db.Fines
            .AsNoTracking()
            .Include(x => x.Payments)
            .Include(x => x.BorrowingDetail)
                .ThenInclude(x => x.Borrowing)
                    .ThenInclude(x => x.User)
            .Include(x => x.BorrowingDetail)
                .ThenInclude(x => x.BookCopy)
                    .ThenInclude(x => x.Book)
            .Where(x =>
                x.DeletedAt == null &&
                (!userId.HasValue ||
                 x.BorrowingDetail.Borrowing.UserId == userId));
    }

    public static FineResponse Map(Fine fine)
    {
        var paid = fine.Payments
                .Where(x => x.Status == "Completed")
            .Sum(x => x.Amount);
        var pending = fine.Payments.Where(x => x.Status == "Pending").Sum(x => x.Amount);
        var endDate = LibraryBusinessDate.Today(fine.BorrowingDetail.ReturnDate ?? DateTime.UtcNow);

        return new FineResponse
        {
            Id = fine.Id,
            BorrowingDetailId = fine.BorrowingDetailId,
            UserId = fine.BorrowingDetail.Borrowing.UserId,
            BorrowerName = fine.BorrowingDetail.Borrowing.User?.FullName ?? "",
            BorrowerCode = fine.BorrowingDetail.Borrowing.User?.UserCode,
            BookTitle = fine.BorrowingDetail.BookCopy.Book?.Title ?? "",
            CopyCode = fine.BorrowingDetail.BookCopy.CopyCode,
            DueDate = fine.BorrowingDetail.DueDate,
            OverdueDays = fine.FineType == "Overdue" ? Math.Max(0, endDate.DayNumber - fine.BorrowingDetail.DueDate.DayNumber) : 0,
            FineType = fine.FineType,
            Amount = fine.Amount,
            PaidAmount = paid,
            PendingAmount = pending,
            OutstandingAmount = fine.Status == "Waived" ? 0 : Math.Max(0m, fine.Amount - paid),
            Status = fine.Status,
            Reason = fine.Reason,
            CreatedAt = fine.CreatedAt,
            UpdatedAt = fine.UpdatedAt
        };
    }

    public async Task<FineResponse> SaveFine(
        Guid? id,
        FineRequest request)
    {
        PolicyService.Validate(request);
        PolicyService.Money(request.Amount);

        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        var detail = await db.BorrowingDetails
            .Include(x => x.Borrowing)
            .SingleOrDefaultAsync(x =>
                x.Id == request.BorrowingDetailId)
            ?? throw new KeyNotFoundException(
                "Borrowing detail not found.");

        if (detail.ReturnDate == null)
        {
            throw new InvalidOperationException(
                "Resolve the return or lost copy before assessing a fine.");
        }

        var entity = id.HasValue
            ? await db.Fines
                .Include(x => x.Payments)
                .SingleOrDefaultAsync(x =>
                    x.Id == id &&
                    x.DeletedAt == null)
                ?? throw new KeyNotFoundException("Fine not found.")
            : new Fine();

        if (id.HasValue &&
            (entity.BorrowingDetailId != request.BorrowingDetailId ||
             entity.FineType != request.FineType))
        {
            throw new ArgumentException(
                "The borrowing detail and fine type cannot be changed.");
        }

        if (entity.Payments.Count != 0 || entity.Status == "Waived")
        {
            throw new InvalidOperationException(
                "A waived fine or fine with payment history cannot be edited.");
        }

        var fineExists = await db.Fines.AnyAsync(x =>
            x.Id != entity.Id &&
            x.BorrowingDetailId == request.BorrowingDetailId &&
            x.FineType == request.FineType &&
            x.DeletedAt == null);

        if (fineExists)
        {
            throw new InvalidOperationException(
                "This fine type already exists for the borrowing detail.");
        }

        entity.BorrowingDetailId = detail.Id;
        entity.BorrowingDetail = detail;
        entity.FineType = request.FineType;
        entity.Amount = request.Amount;
        entity.Reason = request.Reason.Trim();

        if (id.HasValue)
        {
            entity.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            db.Fines.Add(entity);
        }

        var assessment = await db.FineAssessments.SingleOrDefaultAsync(x =>
            x.BorrowingDetailId == detail.Id && x.FineType == request.FineType && x.Status == "Pending");
        if (assessment != null)
        {
            assessment.Status = "Assessed";
            assessment.FineId = entity.Id;
            assessment.Reason = "Manually assessed: " + request.Reason.Trim();
            if (assessment.Reason.Length > 255) assessment.Reason = assessment.Reason[..255];
            assessment.UpdatedAt = DateTime.UtcNow;
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return Map(entity);
    }

    public async Task WaiveOrDelete(
        Guid id,
        string reason,
        bool delete)
    {
        PolicyService.Validate(new ReasonRequest
        {
            Reason = reason
        });

        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        var fine = await db.Fines
            .Include(x => x.Payments)
            .SingleOrDefaultAsync(x =>
                x.Id == id &&
                x.DeletedAt == null)
            ?? throw new KeyNotFoundException("Fine not found.");

        if (fine.Payments.Count != 0 || fine.Status == "Waived")
        {
            throw new InvalidOperationException(
                "Fine has payment history or has already been waived.");
        }

        fine.Reason = reason.Trim();
        fine.UpdatedAt = DateTime.UtcNow;

        if (delete)
        {
            fine.DeletedAt = fine.UpdatedAt;
        }
        else
        {
            fine.Status = "Waived";
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    public async Task<Payment> Pay(PaymentRequest request)
    {
        PolicyService.Validate(request);
        PolicyService.Money(request.Amount);

        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        var existing = await db.Payments
            .SingleOrDefaultAsync(x =>
                x.TransactionCode == request.TransactionCode);

        if (existing != null)
        {
            if (existing.FineId != request.FineId ||
                existing.Amount != request.Amount ||
                existing.PaymentMethod != request.PaymentMethod ||
                existing.Note != request.Note?.Trim() ||
                existing.Status != "Completed")
            {
                throw new InvalidOperationException(
                    "Transaction code has already been used for a different or voided payment.");
            }

            await tx.CommitAsync();

            return existing;
        }

        var fine = await db.Fines
            .Include(x => x.Payments)
            .SingleOrDefaultAsync(x =>
                x.Id == request.FineId &&
                x.DeletedAt == null)
            ?? throw new KeyNotFoundException("Fine not found.");

        if (fine.Status is "Paid" or "Waived")
        {
            throw new InvalidOperationException(
                "Fine is already paid or waived.");
        }

        var paid = fine.Payments
            .Where(x => x.Status == "Completed")
            .Sum(x => x.Amount);

        var outstanding = fine.Amount - paid;
        if (outstanding <= 0)
            throw new InvalidOperationException("Fine has no outstanding balance.");
        if (request.Amount > outstanding)
        {
            throw new InvalidOperationException(
                "Payment exceeds the outstanding fine amount.");
        }

        var payment = new Payment
        {
            FineId = fine.Id,
            Amount = request.Amount,
            PaymentMethod = request.PaymentMethod,
            TransactionCode = request.TransactionCode,
            Note = request.Note?.Trim(),
            Status = "Completed"
        };

        db.Payments.Add(payment);

        fine.Status = paid + request.Amount == fine.Amount
            ? "Paid"
            : "PartiallyPaid";

        fine.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return payment;
    }

    public async Task<Payment> CreatePendingVnPayPayment(Guid fineId, decimal amount, Guid? userId = null)
    {
        PolicyService.Money(amount);
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var fine = await db.Fines.Include(x => x.Payments).SingleOrDefaultAsync(x => x.Id == fineId && x.DeletedAt == null &&
            (!userId.HasValue || x.BorrowingDetail.Borrowing.UserId == userId))
            ?? throw new KeyNotFoundException("Fine not found.");
        if (fine.Status is "Paid" or "Waived") throw new InvalidOperationException("Fine is already paid or waived.");
        var paid = fine.Payments.Where(x => x.Status == "Completed").Sum(x => x.Amount);
        var pending = fine.Payments.Where(x => x.Status == "Pending").Sum(x => x.Amount);
        if (amount > fine.Amount - paid - pending) throw new InvalidOperationException("Payment exceeds the outstanding fine amount.");
        var payment = new Payment { FineId = fine.Id, Amount = amount, PaymentMethod = "VNPay", TransactionCode = $"VNP-{Guid.NewGuid():N}", Status = "Pending", Note = "VNPay" };
        db.Payments.Add(payment);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return payment;
    }

    public async Task<bool> CompleteVnPayPayment(Guid paymentId, string transactionCode, bool successful)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var payment = await db.Payments.Include(x => x.Fine).ThenInclude(x => x.Payments).SingleOrDefaultAsync(x => x.Id == paymentId)
            ?? throw new KeyNotFoundException("Payment not found.");
        if (payment.Status != "Pending") { await tx.CommitAsync(); return payment.Status == "Completed"; }
        var returnIntent = await db.VnPayReturnIntents.SingleOrDefaultAsync(x => x.PaymentId == paymentId && x.Status == "Pending");
        if (returnIntent != null)
        {
            await queue.LockAsync(60000);
            if (!successful)
            {
                payment.Status = "Voided";
                payment.Note = "VNPay return payment failed or was cancelled.";
                returnIntent.Status = "Failed";
                await db.SaveChangesAsync(); await tx.CommitAsync(); return false;
            }

            var detail = await db.BorrowingDetails.Include(x => x.BookCopy).Include(x => x.Borrowing).ThenInclude(x => x.Details)
                .SingleOrDefaultAsync(x => x.Id == returnIntent.BorrowingDetailId)
                ?? throw new KeyNotFoundException("Return item not found.");
            if (detail.ReturnDate != null || detail.BookCopy.Status != "Borrowed")
            {
                payment.Status = "Voided"; payment.Note = "Return could not be applied because the copy state changed.";
                returnIntent.Status = "Failed"; await db.SaveChangesAsync(); await tx.CommitAsync(); return false;
            }
            var fineIds = JsonSerializer.Deserialize<Guid[]>(returnIntent.FineIdsJson) ?? [];
            var fines = await db.Fines.Where(x => fineIds.Contains(x.Id) && x.BorrowingDetailId == detail.Id && x.DeletedAt == null)
                .OrderBy(x => x.Id == payment.FineId ? 0 : 1).ThenBy(x => x.Id).ToListAsync();
            if (fines.Count != fineIds.Length || fines.Sum(x => x.Amount) != returnIntent.Amount || payment.Amount != returnIntent.Amount)
            {
                payment.Status = "Voided"; payment.Note = "Return fine balance changed before VNPay confirmation.";
                returnIntent.Status = "Failed"; await db.SaveChangesAsync(); await tx.CommitAsync(); return false;
            }
            var usedTxn = string.IsNullOrWhiteSpace(transactionCode) ? payment.TransactionCode : transactionCode;
            var baseTxn = $"{payment.TransactionCode}-{(usedTxn.Length > 45 ? usedTxn[..45] : usedTxn)}";
            var originalTotal = payment.Amount;
            payment.Amount = fines[0].Amount;
            payment.TransactionCode = baseTxn.Length > 100 ? baseTxn[..100] : baseTxn;
            payment.Status = "Completed"; payment.PaymentDate = DateTime.UtcNow; payment.Note = "VNPay return payment confirmed.";
            for (var index = 0; index < fines.Count; index++)
            {
                var assessedFine = fines[index];
                assessedFine.Status = "Paid"; assessedFine.UpdatedAt = DateTime.UtcNow;
                if (index == 0) continue;
                var suffix = $"-{index + 1}";
                var txnCode = baseTxn.Length + suffix.Length <= 100 ? baseTxn + suffix : baseTxn[..(100 - suffix.Length)] + suffix;
                db.Payments.Add(new Payment
                {
                    FineId = assessedFine.Id, Amount = assessedFine.Amount, PaymentMethod = "VNPay", TransactionCode = txnCode,
                    Status = "Completed", PaymentDate = DateTime.UtcNow, Note = "Allocated from VNPay return payment."
                });
            }
            if (originalTotal != fines.Sum(x => x.Amount)) throw new InvalidOperationException("VNPay return amount does not match assessed fines.");
            detail.ReturnDate = DateTime.UtcNow; detail.ReturnedBy = returnIntent.LibrarianId;
            detail.ConditionOnReturn = returnIntent.Condition; detail.ReturnNote = returnIntent.Note;
            detail.BookCopy.Condition = returnIntent.Condition;
            detail.BookCopy.Status = returnIntent.Condition is "Damaged" or "Lost" ? returnIntent.Condition : "Available";
            detail.BookCopy.UpdatedAt = DateTime.UtcNow;
            detail.Borrowing.Status = detail.Borrowing.Details.All(x => x.ReturnDate != null || x.Id == detail.Id) ? "Returned" : "PartiallyReturned";
            detail.Borrowing.ReturnDate = detail.Borrowing.Status == "Returned" ? DateTime.UtcNow : null;
            detail.Borrowing.UpdatedAt = DateTime.UtcNow;
            returnIntent.Status = "Completed";
            await db.SaveChangesAsync();
            await queue.ProcessAsync(detail.BookCopy.BookId);
            await tx.CommitAsync(); return true;
        }
        var fine = payment.Fine;
        if (!successful) { payment.Status = "Voided"; payment.Note = "VNPay payment failed or was cancelled."; await db.SaveChangesAsync(); await tx.CommitAsync(); return false; }
        if (fine.Status is "Paid" or "Waived")
        {
            payment.Status = "Voided"; payment.Note = "Fine was already settled before VNPay confirmation.";
            await db.SaveChangesAsync(); await tx.CommitAsync(); return false;
        }
        if (fine.Status is "Paid" or "Waived" || fine.Payments.Where(x => x.Id != payment.Id && x.Status == "Completed").Sum(x => x.Amount) + payment.Amount > fine.Amount)
        {
            payment.Status = "Voided"; payment.Note = "Payment could not be applied because the fine balance changed.";
            await db.SaveChangesAsync(); await tx.CommitAsync(); return false;
        }
        payment.Status = "Completed";
        payment.TransactionCode = $"{payment.TransactionCode}-{(transactionCode.Length > 60 ? transactionCode[..60] : transactionCode)}";
        payment.PaymentDate = DateTime.UtcNow;
        payment.Note = "VNPay transaction confirmed.";
        var paid = fine.Payments.Where(x => x.Status == "Completed").Sum(x => x.Amount);
        fine.Status = paid == fine.Amount ? "Paid" : "PartiallyPaid";
        fine.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(); await tx.CommitAsync(); return true;
    }

    public Task<Payment?> FindPayment(Guid id) => db.Payments.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id);
    public async Task<decimal?> FindVnPayOrderAmount(Guid id) =>
        await db.VnPayReturnIntents.AsNoTracking().Where(x => x.PaymentId == id).Select(x => (decimal?)x.Amount).SingleOrDefaultAsync()
        ?? await db.Payments.AsNoTracking().Where(x => x.Id == id).Select(x => (decimal?)x.Amount).SingleOrDefaultAsync();

    public async Task VoidPayment(Guid id, string reason)
    {
        PolicyService.Validate(new ReasonRequest
        {
            Reason = reason
        });

        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        var payment = await db.Payments
            .Include(x => x.Fine)
                .ThenInclude(x => x.Payments)
            .SingleOrDefaultAsync(x => x.Id == id)
            ?? throw new KeyNotFoundException("Payment not found.");

        if (payment.Status != "Completed")
        {
            throw new InvalidOperationException(
                "Payment is already voided.");
        }

        payment.Status = "Voided";
        payment.Note = reason.Trim();

        var fine = payment.Fine;

        var paid = fine.Payments
            .Where(x => x.Status == "Completed")
            .Sum(x => x.Amount);

        fine.Status = paid == 0
            ? "Unpaid"
            : paid == fine.Amount
                ? "Paid"
                : "PartiallyPaid";

        fine.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    public IQueryable<FineAssessment> AssessmentQuery(Guid? userId = null) => db.FineAssessments
        .AsNoTracking().Where(x => !userId.HasValue || x.BorrowingDetail.Borrowing.UserId == userId);

    public async Task<FineAssessment> ResolveAssessment(Guid id, Guid? membershipId = null)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var assessment = await db.FineAssessments.Include(x => x.BorrowingDetail).ThenInclude(x => x.Borrowing)
            .SingleOrDefaultAsync(x => x.Id == id) ?? throw new KeyNotFoundException("Fine assessment not found.");
        // Idempotent after successful resolution.
        if (assessment.Status != "Pending") { await tx.CommitAsync(); return assessment; }
        if (assessment.MembershipId.HasValue && membershipId.HasValue && assessment.MembershipId != membershipId)
            throw new ArgumentException("The membership recorded at return cannot be changed.");
        var policyMembership = assessment.MembershipId ?? membershipId
            ?? throw new ArgumentException("Specify a membership for this legacy return before assessing its charge.");
        var policy = await db.FinePolicies.SingleOrDefaultAsync(x => x.MembershipId == policyMembership &&
            x.FineType == assessment.FineType && x.Status && x.DeletedAt == null &&
            x.EffectiveFrom <= assessment.AssessmentDate &&
            (x.EffectiveTo == null || x.EffectiveTo >= assessment.AssessmentDate))
            ?? throw new InvalidOperationException("Configure a policy effective on the original return date before resolving this assessment.");
        var amount = policy.FixedAmount + (assessment.FineType == "Overdue" ? policy.AmountPerDay * assessment.OverdueDays : 0);
        PolicyService.Money(amount, true);
        if (await db.Fines.AnyAsync(x => x.BorrowingDetailId == assessment.BorrowingDetailId && x.FineType == assessment.FineType && x.DeletedAt == null))
            throw new InvalidOperationException("A fine already exists; reconcile this assessment before retrying.");
        assessment.MembershipId = policyMembership;
        if (amount > 0)
        {
            var fine = new Fine
            {
                BorrowingDetailId = assessment.BorrowingDetailId, FineType = assessment.FineType,
                Amount = amount, Reason = $"Assessed from return on {assessment.AssessmentDate:yyyy-MM-dd}; policy {policy.Id}."
            };
            db.Fines.Add(fine);
            assessment.FineId = fine.Id;
            assessment.Status = "Assessed";
        }
        else assessment.Status = "NoCharge";
        assessment.Reason = $"Resolved using policy {policy.Id} effective on {assessment.AssessmentDate:yyyy-MM-dd}.";
        assessment.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return assessment;
    }

    // Called inside the return transaction.
    // Rates effective on the resolution date apply.
    public async Task AssessReturn(
        BorrowingDetail detail,
        Guid? membershipId,
        DateTime resolvedAt)
    {
        var today = LibraryBusinessDate.Today(resolvedAt);

        var overdueDays = Math.Max(
            0,
            today.DayNumber - detail.DueDate.DayNumber);

        var types = new List<string>();

        if (overdueDays > 0)
        {
            types.Add("Overdue");
        }

        if (detail.ConditionOnReturn is "Damaged" or "Lost")
        {
            types.Add(detail.ConditionOnReturn);
        }

        foreach (var type in types)
        {
            var fineExists = await db.Fines.AnyAsync(x =>
                x.BorrowingDetailId == detail.Id &&
                x.FineType == type &&
                x.DeletedAt == null);

            if (fineExists)
            {
                continue;
            }

            var policy = await db.FinePolicies
                .SingleOrDefaultAsync(x =>
                    x.MembershipId == membershipId &&
                    x.FineType == type &&
                    x.Status &&
                    x.DeletedAt == null &&
                    x.EffectiveFrom <= today &&
                    (x.EffectiveTo == null ||
                     x.EffectiveTo >= today));

            if (policy == null)
            {
                if (!await db.FineAssessments.AnyAsync(x => x.BorrowingDetailId == detail.Id && x.FineType == type))
                {
                    db.FineAssessments.Add(new FineAssessment
                    {
                        BorrowingDetailId = detail.Id, BorrowingDetail = detail, FineType = type,
                        MembershipId = membershipId, AssessmentDate = today, OverdueDays = overdueDays,
                        Reason = $"Missing effective {type} policy at return; charge requires assessment."
                    });
                }
                continue;
            }

            var amount = policy.FixedAmount +
                (type == "Overdue"
                    ? policy.AmountPerDay * overdueDays
                    : 0);

            PolicyService.Money(amount, true);

            if (amount == 0)
            {
                continue;
            }

            db.Fines.Add(new Fine
            {
                BorrowingDetailId = detail.Id,
                FineType = type,
                Amount = amount,
                Reason = type == "Overdue"
                    ? $"Returned {overdueDays} day(s) overdue."
                    : $"Copy resolved as {type}."
            });
        }
    }
}
