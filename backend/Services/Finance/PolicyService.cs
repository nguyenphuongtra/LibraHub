
using System.ComponentModel.DataAnnotations;
using System.Data;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services.Finance;

public class PolicyService(ApplicationDbContext db)
{
    internal static void Validate(object request)
    {
        var errors = new List<ValidationResult>();

        if (!Validator.TryValidateObject(
                request,
                new ValidationContext(request),
                errors,
                true))
        {
            throw new ArgumentException(
                string.Join(" ", errors.Select(e => e.ErrorMessage)));
        }
    }

    internal static void Money(
        decimal amount,
        bool allowZero = false)
    {
        if (amount < 0 ||
            (!allowZero && amount == 0) ||
            amount > 99999999.99m ||
            decimal.Round(amount, 2) != amount)
        {
            throw new ArgumentException(
                "Amount must have at most two decimal places and fit decimal(10,2).");
        }
    }

    private async Task MembershipExists(Guid id)
    {
        var exists = await db.Memberships.AnyAsync(x =>
            x.Id == id &&
            x.DeletedAt == null &&
            x.Status);

        if (!exists)
        {
            throw new ArgumentException(
                "An active membership is required.");
        }
    }

    private static void Dates(
        DateOnly from,
        DateOnly? to)
    {
        if (from == default ||
            (to.HasValue && to.Value < from))
        {
            throw new ArgumentException(
                "Effective dates are invalid; end date must be on or after start date.");
        }
    }

    public async Task<Membership> SaveMembership(
        Guid? id,
        MembershipRequest request)
    {
        Validate(request);

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            throw new ArgumentException(
                "Membership name is required.");
        }

        var entity = id.HasValue
            ? await db.Memberships
                .SingleOrDefaultAsync(x =>
                    x.Id == id &&
                    x.DeletedAt == null)
                ?? throw new KeyNotFoundException(
                    "Membership not found.")
            : new Membership();

        var name = request.Name.Trim();

        var nameExists = await db.Memberships.AnyAsync(x =>
            x.Id != entity.Id &&
            x.Name == name &&
            x.DeletedAt == null);

        if (nameExists)
        {
            throw new InvalidOperationException(
                "Membership name already exists.");
        }

        entity.Name = name;
        entity.Status = request.Status;

        if (id.HasValue)
        {
            entity.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            db.Memberships.Add(entity);
        }

        await db.SaveChangesAsync();

        return entity;
    }

    public async Task DeleteMembership(Guid id)
    {
        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        var entity = await db.Memberships
            .SingleOrDefaultAsync(x =>
                x.Id == id &&
                x.DeletedAt == null)
            ?? throw new KeyNotFoundException(
                "Membership not found.");

        var hasUsers = await db.Users.AnyAsync(x =>
            x.MembershipId == id &&
            x.DeletedAt == null);

        var hasBorrowingPolicies = await db.BorrowingPolicies.AnyAsync(x =>
            x.MembershipId == id &&
            x.DeletedAt == null);

        var hasFinePolicies = await db.FinePolicies.AnyAsync(x =>
            x.MembershipId == id &&
            x.DeletedAt == null);

        if (hasUsers || hasBorrowingPolicies || hasFinePolicies)
        {
            throw new InvalidOperationException(
                "Membership is referenced by users or policies.");
        }

        entity.DeletedAt = DateTime.UtcNow;
        entity.UpdatedAt = entity.DeletedAt.Value;
        entity.Status = false;

        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    public async Task AssignMembership(
        Guid userId,
        Guid membershipId)
    {
        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        await MembershipExists(membershipId);

        var user = await db.Users
            .SingleOrDefaultAsync(x =>
                x.Id == userId &&
                x.DeletedAt == null)
            ?? throw new KeyNotFoundException(
                "User not found.");

        user.MembershipId = membershipId;
        user.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    public async Task<BorrowingPolicy> SaveBorrowingPolicy(
        Guid? id,
        BorrowingPolicyRequest request)
    {
        Validate(request);
        Dates(request.EffectiveFrom, request.EffectiveTo);

        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        await MembershipExists(request.MembershipId);

        var entity = id.HasValue
            ? await db.BorrowingPolicies
                .SingleOrDefaultAsync(x =>
                    x.Id == id &&
                    x.DeletedAt == null)
                ?? throw new KeyNotFoundException(
                    "Borrowing policy not found.")
            : new BorrowingPolicy();

        if (request.Status)
        {
            var hasOverlap = await db.BorrowingPolicies.AnyAsync(x =>
                x.Id != entity.Id &&
                x.DeletedAt == null &&
                x.Status &&
                x.MembershipId == request.MembershipId &&
                (x.EffectiveTo == null ||
                 x.EffectiveTo >= request.EffectiveFrom) &&
                (!request.EffectiveTo.HasValue ||
                 x.EffectiveFrom <= request.EffectiveTo));

            if (hasOverlap)
            {
                throw new InvalidOperationException(
                    "An active borrowing policy overlaps this date range.");
            }
        }

        entity.MembershipId = request.MembershipId;
        entity.MaxBooks = request.MaxBooks;
        entity.BorrowDays = request.BorrowDays;
        entity.MaxRenewals = request.MaxRenewals;
        entity.EffectiveFrom = request.EffectiveFrom;
        entity.EffectiveTo = request.EffectiveTo;
        entity.Status = request.Status;

        if (id.HasValue)
        {
            entity.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            db.BorrowingPolicies.Add(entity);
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return entity;
    }

    public async Task<FinePolicy> SaveFinePolicy(
        Guid? id,
        FinePolicyRequest request)
    {
        Validate(request);
        Dates(request.EffectiveFrom, request.EffectiveTo);

        Money(request.AmountPerDay, true);
        Money(request.FixedAmount, true);

        if (request.FineType != "Overdue" &&
            request.AmountPerDay != 0)
        {
            throw new ArgumentException(
                "Only overdue fines support a daily rate.");
        }

        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        await MembershipExists(request.MembershipId);

        var entity = id.HasValue
            ? await db.FinePolicies
                .SingleOrDefaultAsync(x =>
                    x.Id == id &&
                    x.DeletedAt == null)
                ?? throw new KeyNotFoundException(
                    "Fine policy not found.")
            : new FinePolicy();

        if (request.Status)
        {
            var hasOverlap = await db.FinePolicies.AnyAsync(x =>
                x.Id != entity.Id &&
                x.DeletedAt == null &&
                x.Status &&
                x.MembershipId == request.MembershipId &&
                x.FineType == request.FineType &&
                (x.EffectiveTo == null ||
                 x.EffectiveTo >= request.EffectiveFrom) &&
                (!request.EffectiveTo.HasValue ||
                 x.EffectiveFrom <= request.EffectiveTo));

            if (hasOverlap)
            {
                throw new InvalidOperationException(
                    "An active fine policy overlaps this membership, type and date range.");
            }
        }

        entity.MembershipId = request.MembershipId;
        entity.FineType = request.FineType;
        entity.AmountPerDay = request.AmountPerDay;
        entity.FixedAmount = request.FixedAmount;
        entity.EffectiveFrom = request.EffectiveFrom;
        entity.EffectiveTo = request.EffectiveTo;
        entity.Status = request.Status;

        if (id.HasValue)
        {
            entity.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            db.FinePolicies.Add(entity);
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return entity;
    }

    public async Task DeletePolicy(
        Guid id,
        bool finePolicy)
    {
        await using var tx = await db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable);

        if (finePolicy)
        {
            var entity = await db.FinePolicies
                .SingleOrDefaultAsync(x =>
                    x.Id == id &&
                    x.DeletedAt == null)
                ?? throw new KeyNotFoundException(
                    "Fine policy not found.");

            entity.DeletedAt = DateTime.UtcNow;
            entity.UpdatedAt = entity.DeletedAt.Value;
            entity.Status = false;
        }
        else
        {
            var entity = await db.BorrowingPolicies
                .SingleOrDefaultAsync(x =>
                    x.Id == id &&
                    x.DeletedAt == null)
                ?? throw new KeyNotFoundException(
                    "Borrowing policy not found.");

            entity.DeletedAt = DateTime.UtcNow;
            entity.UpdatedAt = entity.DeletedAt.Value;
            entity.Status = false;
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    public async Task<(Guid membershipId, DateOnly dueDate)> CheckBorrowing(
        Guid userId,
        int requestedCount,
        DateOnly? requestedDueDate)
    {
        var today = LibraryBusinessDate.Today();

        var user = await db.Users
            .Include(x => x.Membership)
            .SingleAsync(x => x.Id == userId);

        if (user.MembershipId == null ||
            user.Membership == null ||
            !user.Membership.Status ||
            user.Membership.DeletedAt != null)
        {
            throw new InvalidOperationException(
                "Assign an active membership before borrowing.");
        }

        var policy = await db.BorrowingPolicies
            .SingleOrDefaultAsync(x =>
                x.MembershipId == user.MembershipId &&
                x.Status &&
                x.DeletedAt == null &&
                x.EffectiveFrom <= today &&
                (x.EffectiveTo == null ||
                 x.EffectiveTo >= today))
            ?? throw new InvalidOperationException(
                "No effective borrowing policy exists for this membership.");

        var active = db.BorrowingDetails
            .Where(x =>
                x.Borrowing.UserId == userId &&
                x.ReturnDate == null);

        var overdueCopies = await active
            .Where(x => x.DueDate < today)
            .OrderBy(x => x.DueDate)
            .Select(x => new { x.BookCopy.CopyCode, x.DueDate })
            .ToListAsync();

        if (overdueCopies.Count > 0)
        {
            throw new InvalidOperationException(
                $"Việc mượn sách sẽ bị tạm dừng cho đến khi sách quá hạn được trả lại và mọi khoản phí phạt quá hạn được thanh toán. Vui lòng trả lại những cuốn sách này trước: {string.Join(", ", overdueCopies.Select(x => $"{x.CopyCode} (due {x.DueDate:yyyy-MM-dd})"))}.");
        }

        var activeCount = await active.CountAsync();

        if (activeCount + requestedCount > policy.MaxBooks)
        {
            throw new InvalidOperationException(
                "Borrowing limit exceeded.");
        }

        if (await db.FineAssessments.AnyAsync(x => x.Status == "Pending" && x.BorrowingDetail.Borrowing.UserId == userId))
            throw new InvalidOperationException("Borrowing is blocked until pending return charges are assessed and paid.");

        var hasOutstandingFines = await db.Fines.AnyAsync(x =>
            x.BorrowingDetail.Borrowing.UserId == userId &&
            x.DeletedAt == null &&
            (x.Status == "Unpaid" ||
             x.Status == "PartiallyPaid"));

        if (hasOutstandingFines)
        {
            throw new InvalidOperationException(
                "Borrowing is blocked until all outstanding fines are paid.");
        }

        var limit = today.AddDays(policy.BorrowDays);

        if (requestedDueDate.HasValue &&
            (requestedDueDate < today ||
             requestedDueDate > limit))
        {
            throw new ArgumentException(
                "Due date exceeds the borrowing policy or is in the past.");
        }

        return (
            user.MembershipId.Value,
            requestedDueDate ?? limit
        );
    }
}
