using System.Data;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Renewals;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Services.Finance;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services;

public sealed class RenewalService(ApplicationDbContext db, ReservationQueue queue)
{
    private IQueryable<RenewalRequest> Query(Guid? userId) => db.RenewalRequests
        .Include(r => r.BorrowingDetail).ThenInclude(d => d.Borrowing)
        .Include(r => r.BorrowingDetail).ThenInclude(d => d.Borrowing).ThenInclude(b => b.User)
        .Include(r => r.BorrowingDetail).ThenInclude(d => d.BookCopy).ThenInclude(c => c.Book)
        .Where(r => !userId.HasValue || r.BorrowingDetail.Borrowing.UserId == userId);

    public async Task<(IEnumerable<RenewalResponseDto> Items, int Total)> GetAllAsync(
        Guid? userId, Guid? detailId, string? status, int page, int pageSize)
    {
        var query = Query(userId).AsNoTracking();
        if (detailId.HasValue) query = query.Where(r => r.BorrowingDetailId == detailId);
        if (status != null) query = query.Where(r => r.Status == status);
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(r => r.RequestedAt).ThenBy(r => r.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return (items.Select(Map), total);
    }

    public async Task<RenewalResponseDto> GetAsync(Guid id, Guid? userId) => Map(
        await Query(userId).AsNoTracking().SingleOrDefaultAsync(r => r.Id == id)
            ?? throw new KeyNotFoundException("Renewal request not found."));

    private async Task ValidateAsync(BorrowingDetail detail, DateOnly requestedDate)
    {
        var today = LibraryBusinessDate.Today();
        if (detail.ReturnDate != null || detail.Borrowing.DeletedAt != null || detail.BookCopy.DeletedAt != null || detail.BookCopy.Status != "Borrowed")
            throw new InvalidOperationException("Only an outstanding borrowed copy can be renewed.");
        if (detail.DueDate < today) throw new InvalidOperationException("Overdue copies cannot be renewed.");
        var user = await db.Users.SingleAsync(u => u.Id == detail.Borrowing.UserId);
        if (user.DeletedAt != null || user.Status != UserStatus.Active)
            throw new InvalidOperationException("Borrower account is inactive.");
        var membershipId = detail.Borrowing.MembershipId ?? user.MembershipId;
        if (!await db.Memberships.AnyAsync(m => m.Id == membershipId && m.Status && m.DeletedAt == null))
            throw new InvalidOperationException("An active membership is required for renewal.");
        var policy = await db.BorrowingPolicies.SingleOrDefaultAsync(p => p.MembershipId == membershipId &&
            p.Status && p.DeletedAt == null && p.EffectiveFrom <= today && (p.EffectiveTo == null || p.EffectiveTo >= today))
            ?? throw new InvalidOperationException("No effective borrowing policy exists for renewal.");
        if (detail.RenewalCount >= policy.MaxRenewals)
            throw new InvalidOperationException("Maximum renewals reached for this copy.");
        if (requestedDate <= detail.DueDate || requestedDate > detail.DueDate.AddDays(policy.BorrowDays))
            throw new ArgumentException("Requested due date must extend the current due date by no more than the policy's BorrowDays.");
        if (await db.Reservations.AnyAsync(r => r.BookId == detail.BookCopy.BookId && r.DeletedAt == null &&
            r.UserId != user.Id && (r.Status == "Waiting" || r.Status == "ReadyForPickup")))
            throw new InvalidOperationException("Another member has an active reservation for this title.");
    }

    private async Task<FinePolicy?> GetRenewalFeePolicyAsync(Guid membershipId, DateOnly today) =>
        await db.FinePolicies.SingleOrDefaultAsync(p => p.MembershipId == membershipId &&
            p.FineType == "Renewal" && p.Status && p.DeletedAt == null &&
            p.EffectiveFrom <= today && (p.EffectiveTo == null || p.EffectiveTo >= today));

    public async Task<RenewalFeePreviewDto> GetFeePreviewAsync(Guid ownerId, Guid borrowingDetailId)
    {
        var detail = await db.BorrowingDetails.Include(d => d.Borrowing)
            .SingleOrDefaultAsync(d => d.Id == borrowingDetailId && d.Borrowing.UserId == ownerId)
            ?? throw new KeyNotFoundException("Borrowing detail not found.");
        var membershipId = detail.Borrowing.MembershipId ?? await db.Users
            .Where(user => user.Id == ownerId).Select(user => user.MembershipId).SingleAsync()
            ?? throw new InvalidOperationException("An active membership is required for renewal.");
        var today = LibraryBusinessDate.Today();
        var policy = await GetRenewalFeePolicyAsync(membershipId, today);
        return new RenewalFeePreviewDto { Amount = policy?.FixedAmount ?? 0m };
    }

    public async Task<RenewalResponseDto> CreateAsync(Guid ownerId, RenewalCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Reason) || dto.Reason.Trim().Length > 500)
            throw new ArgumentException("Provide a reason of at most 500 characters.");
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        await queue.LockAsync();
        var detail = await db.BorrowingDetails.Include(d => d.Borrowing).Include(d => d.BookCopy)
            .SingleOrDefaultAsync(d => d.Id == dto.BorrowingDetailId && d.Borrowing.UserId == ownerId)
            ?? throw new KeyNotFoundException("Borrowing detail not found.");
        await ValidateAsync(detail, dto.RequestedDueDate);
        var membershipId = detail.Borrowing.MembershipId ?? await db.Users
            .Where(user => user.Id == ownerId).Select(user => user.MembershipId).SingleAsync()
            ?? throw new InvalidOperationException("An active membership is required for renewal.");
        var feePolicy = await GetRenewalFeePolicyAsync(membershipId, LibraryBusinessDate.Today());
        if (feePolicy == null)
            throw new InvalidOperationException("No effective renewal fee policy exists for your membership today. Contact the library before submitting a renewal request.");
        if (await db.RenewalRequests.AnyAsync(r => r.BorrowingDetailId == detail.Id && r.Status == "Pending"))
            throw new InvalidOperationException("A pending renewal request already exists for this copy.");
        var request = new RenewalRequest
        {
            BorrowingDetail = detail,
            OriginalDueDate = detail.DueDate,
            RequestedDueDate = dto.RequestedDueDate,
            RenewalFeeAmount = feePolicy?.FixedAmount ?? 0m,
            RenewalFeePolicyId = feePolicy?.Id,
            Reason = dto.Reason.Trim()
        };
        db.RenewalRequests.Add(request);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Map(request);
    }

    public async Task<RenewalResponseDto> ReviewAsync(Guid id, Guid reviewerId, RenewalReviewDto dto)
    {
        if (dto.Status is not ("Approved" or "Rejected")) throw new ArgumentException("Invalid review status.");
        if (dto.Status == "Rejected" && string.IsNullOrWhiteSpace(dto.RejectionReason))
            throw new ArgumentException("A rejection reason is required.");
        if (dto.RejectionReason?.Length > 500) throw new ArgumentException("Rejection reason cannot exceed 500 characters.");
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        await queue.LockAsync();
        if (!await db.Users.AnyAsync(u => u.Id == reviewerId && u.Status == UserStatus.Active && u.DeletedAt == null &&
            u.Role != null && u.Role.DeletedAt == null && (u.Role.Name == "Admin" || u.Role.Name == "Librarian")))
            throw new InvalidOperationException("An active librarian or administrator must review the request.");
        var request = await Query(null).Include(r => r.BorrowingDetail).ThenInclude(d => d.BookCopy)
            .SingleOrDefaultAsync(r => r.Id == id) ?? throw new KeyNotFoundException("Renewal request not found.");
        if (request.Status != "Pending") throw new InvalidOperationException("This request has already been reviewed.");
        var detail = request.BorrowingDetail;
        if (dto.Status == "Approved")
        {
            if (detail.DueDate != request.OriginalDueDate)
                throw new InvalidOperationException("The due date changed after this request was submitted.");
            await ValidateAsync(detail, request.RequestedDueDate);
            detail.DueDate = request.RequestedDueDate;
            detail.RenewalCount = checked(detail.RenewalCount + 1);
            if (request.RenewalFeeAmount > 0)
            {
                db.Fines.Add(new Fine
                {
                    BorrowingDetailId = detail.Id,
                    FineType = "Renewal",
                    Amount = request.RenewalFeeAmount,
                    Reason = $"Renewal request {request.Id} approved using policy {request.RenewalFeePolicyId?.ToString() ?? "legacy"}."
                });
            }
            var dates = await db.BorrowingDetails.Where(d => d.BorrowingId == detail.BorrowingId && d.Id != detail.Id)
                .Select(d => d.DueDate).ToListAsync();
            detail.Borrowing.DueDate = dates.Append(detail.DueDate).Max();
            detail.Borrowing.UpdatedAt = DateTime.UtcNow;
        }
        request.Status = dto.Status;
        request.ReviewedBy = reviewerId;
        request.ReviewedAt = DateTime.UtcNow;
        request.RejectionReason = dto.Status == "Rejected" ? dto.RejectionReason!.Trim() : null;
        db.Notifications.Add(new Notification
        {
            UserId = detail.Borrowing.UserId,
            Type = "RenewalReviewed",
            Title = "Kết quả yêu cầu gia hạn",
            Content = dto.Status == "Approved" ? $"Yêu cầu {request.Id} được duyệt. Hạn trả mới: {detail.DueDate:yyyy-MM-dd}."
                : $"Yêu cầu {request.Id} bị từ chối: {request.RejectionReason}"
        });
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Map(request);
    }

    private static RenewalResponseDto Map(RenewalRequest r) => new()
    {
        Id = r.Id,
        BorrowingDetailId = r.BorrowingDetailId,
        UserId = r.BorrowingDetail.Borrowing.UserId,
        BorrowerName = r.BorrowingDetail.Borrowing.User?.FullName ?? "",
        BookTitle = r.BorrowingDetail.BookCopy.Book?.Title ?? "",
        CopyCode = r.BorrowingDetail.BookCopy.CopyCode,
        OriginalDueDate = r.OriginalDueDate,
        RequestedDueDate = r.RequestedDueDate,
        RenewalFeeAmount = r.RenewalFeeAmount,
        Reason = r.Reason,
        Status = r.Status,
        RequestedAt = r.RequestedAt,
        ReviewedBy = r.ReviewedBy,
        ReviewedAt = r.ReviewedAt,
        RejectionReason = r.RejectionReason
    };
}
