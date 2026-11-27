using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Dashboard;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories.StaffDashboard;

public sealed class StaffDashboardRepository(ApplicationDbContext db) : IStaffDashboardRepository
{
    public async Task<StaffDashboardResponseDto> GetMetricsAsync(DateTime dayStartUtc, DateTime nextDayStartUtc,
        DateOnly today, CancellationToken cancellationToken)
    {
        var borrowingQuery = db.Borrowings.AsNoTracking().Where(b => b.DeletedAt == null);
        var detailQuery = db.BorrowingDetails.AsNoTracking().Where(d => d.Borrowing.DeletedAt == null);
        var reservationQuery = db.Reservations.AsNoTracking().Where(r => r.DeletedAt == null);
        return new StaffDashboardResponseDto
        {
            BorrowingsToday = await borrowingQuery.CountAsync(b => b.CreatedAt >= dayStartUtc &&
                b.CreatedAt < nextDayStartUtc, cancellationToken),
            ReturnsToday = await detailQuery.CountAsync(d => d.ReturnDate.HasValue &&
                d.ReturnDate.Value >= dayStartUtc && d.ReturnDate.Value < nextDayStartUtc, cancellationToken),
            ActiveBorrowings = await detailQuery.CountAsync(d => d.ReturnDate == null, cancellationToken),
            OverdueCopies = await detailQuery.CountAsync(d => d.ReturnDate == null && d.DueDate < today, cancellationToken),
            PendingRenewals = await db.RenewalRequests.AsNoTracking().CountAsync(r =>
                r.Status == "Pending" && r.BorrowingDetail.Borrowing.DeletedAt == null, cancellationToken),
            WaitingReservations = await reservationQuery.CountAsync(r => r.Status == "Waiting", cancellationToken),
            ReadyForPickupReservations = await reservationQuery.CountAsync(r => r.Status == "ReadyForPickup", cancellationToken)
        };
    }

    public async Task<List<StaffDashboardRecentActivityDto>> GetRecentBorrowingsAsync(CancellationToken cancellationToken) =>
        await db.Borrowings.AsNoTracking().Where(b => b.DeletedAt == null)
            .OrderByDescending(b => b.CreatedAt).ThenByDescending(b => b.Id).Take(6)
            .Select(b => new StaffDashboardRecentActivityDto
            {
                ActivityType = "BorrowingCreated", Description = "Phiếu mượn được tạo", CreatedAt = b.CreatedAt,
                RelatedId = b.Id, RelatedUserName = b.User == null ? null : b.User.FullName,
                RelatedBookTitle = b.Details.OrderBy(d => d.Id)
                    .Select(d => d.BookCopy.Book == null ? null : d.BookCopy.Book.Title).FirstOrDefault()
            }).ToListAsync(cancellationToken);

    public async Task<List<StaffDashboardRecentActivityDto>> GetRecentReturnsAsync(CancellationToken cancellationToken) =>
        await db.BorrowingDetails.AsNoTracking().Where(d => d.ReturnDate.HasValue && d.Borrowing.DeletedAt == null)
            .OrderByDescending(d => d.ReturnDate).ThenByDescending(d => d.Id).Take(6)
            .Select(d => new StaffDashboardRecentActivityDto
            {
                ActivityType = "CopyReturned", Description = "Thủ thư xác nhận trả sách", CreatedAt = d.ReturnDate!.Value,
                RelatedId = d.BorrowingId, RelatedUserName = d.Borrowing.User == null ? null : d.Borrowing.User.FullName,
                RelatedBookTitle = d.BookCopy.Book == null ? null : d.BookCopy.Book.Title
            }).ToListAsync(cancellationToken);

    public async Task<List<StaffDashboardRecentActivityDto>> GetRecentRenewalRequestsAsync(CancellationToken cancellationToken) =>
        await db.RenewalRequests.AsNoTracking().Where(r => r.BorrowingDetail.Borrowing.DeletedAt == null)
            .OrderByDescending(r => r.RequestedAt).ThenByDescending(r => r.Id).Take(6)
            .Select(r => new StaffDashboardRecentActivityDto
            {
                ActivityType = "RenewalRequested", Description = "Độc giả gửi yêu cầu gia hạn", CreatedAt = r.RequestedAt,
                RelatedId = r.Id,
                RelatedUserName = r.BorrowingDetail.Borrowing.User == null ? null : r.BorrowingDetail.Borrowing.User.FullName,
                RelatedBookTitle = r.BorrowingDetail.BookCopy.Book == null ? null : r.BorrowingDetail.BookCopy.Book.Title
            }).ToListAsync(cancellationToken);

    public async Task<List<StaffDashboardRecentActivityDto>> GetRecentRenewalReviewsAsync(CancellationToken cancellationToken) =>
        await db.RenewalRequests.AsNoTracking()
            .Where(renewal => renewal.ReviewedAt.HasValue && renewal.BorrowingDetail.Borrowing.DeletedAt == null)
            .OrderByDescending(renewal => renewal.ReviewedAt).ThenByDescending(renewal => renewal.Id)
            .Select(renewal => new StaffDashboardRecentActivityDto
            {
                ActivityType = renewal.Status == "Approved" ? "RenewalApproved" : "RenewalRejected",
                Description = renewal.Status == "Approved" ? "Yêu cầu gia hạn được duyệt" : "Yêu cầu gia hạn bị từ chối",
                CreatedAt = renewal.ReviewedAt!.Value, RelatedId = renewal.Id,
                RelatedUserName = renewal.BorrowingDetail.Borrowing.User == null ? null : renewal.BorrowingDetail.Borrowing.User.FullName,
                RelatedBookTitle = renewal.BorrowingDetail.BookCopy.Book == null ? null : renewal.BorrowingDetail.BookCopy.Book.Title
            }).Take(6).ToListAsync(cancellationToken);

    public async Task<List<StaffDashboardRecentActivityDto>> GetRecentReservationsAsync(CancellationToken cancellationToken) =>
        await db.Reservations.AsNoTracking().Where(r => r.DeletedAt == null)
            .OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id).Take(6)
            .Select(r => new StaffDashboardRecentActivityDto
            {
                ActivityType = "ReservationCreated", Description = "Độc giả đặt trước sách", CreatedAt = r.CreatedAt,
                RelatedId = r.Id, RelatedUserName = r.User == null ? null : r.User.FullName,
                RelatedBookTitle = r.Book == null ? null : r.Book.Title
            }).ToListAsync(cancellationToken);
}