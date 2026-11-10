using System.ComponentModel.DataAnnotations;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Dashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Controllers;

/// <summary>
/// Tổng hợp số liệu tại SQL Server thay vì tải các trang API danh sách về client.
/// Chỉ quản trị viên được xem dữ liệu trên toàn thư viện.
/// </summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/dashboard")]
public sealed class AdminDashboardController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AdminDashboardResponseDto>> Get(
        [FromQuery, Range(2020, 2100)] int? year = null,
        CancellationToken cancellationToken = default)
    {
        var selectedYear = year ?? DateTime.UtcNow.Year;
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);

        var metrics = new AdminDashboardMetricsDto
        {
            TotalBooks = await db.Books.AsNoTracking()
                .CountAsync(x => x.DeletedAt == null, cancellationToken),
            TotalCopies = await db.BookCopies.AsNoTracking()
                .CountAsync(x => x.DeletedAt == null, cancellationToken),
            TotalMembers = await db.Users.AsNoTracking()
                .CountAsync(x => x.DeletedAt == null && x.Role != null &&
                    x.Role.Name == "Member", cancellationToken),
            ActiveLoans = await db.BorrowingDetails.AsNoTracking()
                .CountAsync(x => x.ReturnDate == null &&
                    x.Borrowing.DeletedAt == null, cancellationToken),
            OverdueCopies = await db.BorrowingDetails.AsNoTracking()
                .CountAsync(x => x.ReturnDate == null && x.DueDate < today &&
                    x.Borrowing.DeletedAt == null, cancellationToken),
            PendingReservations = await db.Reservations.AsNoTracking()
                .CountAsync(x => x.DeletedAt == null && x.Status == "Pending", cancellationToken),
            AvailableCopies = await db.BookCopies.AsNoTracking()
                .CountAsync(x => x.DeletedAt == null && x.Status == "Available", cancellationToken),
            TotalRevenue = await db.Payments.AsNoTracking()
                .Where(x => x.Status == "Completed" && x.Fine.DeletedAt == null)
                .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m
        };

        var assessableFines = await db.Fines.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.Status != "Waived")
            .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m;
        var settledFines = await db.Payments.AsNoTracking()
            .Where(x => x.Status == "Completed" && x.Fine.DeletedAt == null &&
                x.Fine.Status != "Waived")
            .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m;
        metrics.OutstandingFines = Math.Max(0m, assessableFines - settledFines);

        var loanCounts = await db.Borrowings.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.BorrowDate.Year == selectedYear)
            .GroupBy(x => x.BorrowDate.Month)
            .Select(g => new { Month = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Month, x => x.Count, cancellationToken);

        var memberCounts = await db.Users.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.Role != null &&
                x.Role.Name == "Member" && x.CreatedAt.Year == selectedYear)
            .GroupBy(x => x.CreatedAt.Month)
            .Select(g => new { Month = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Month, x => x.Count, cancellationToken);

        var revenueByMonth = await db.Payments.AsNoTracking()
            .Where(x => x.Status == "Completed" && x.Fine.DeletedAt == null &&
                x.PaymentDate.Year == selectedYear)
            .GroupBy(x => x.PaymentDate.Month)
            .Select(g => new { Month = g.Key, Amount = g.Sum(x => x.Amount) })
            .ToDictionaryAsync(x => x.Month, x => x.Amount, cancellationToken);

        var overdueItems = await db.BorrowingDetails.AsNoTracking()
            .Where(x => x.ReturnDate == null && x.DueDate < today &&
                x.Borrowing.DeletedAt == null)
            .OrderBy(x => x.DueDate).ThenBy(x => x.Id)
            .Take(5)
            .Select(x => new
            {
                x.Id,
                BookTitle = x.BookCopy.Book != null ? x.BookCopy.Book.Title : "Không xác định",
                Borrower = x.Borrowing.User != null ? x.Borrowing.User.FullName : "Không xác định",
                x.DueDate
            })
            .ToListAsync(cancellationToken);

        var recentBorrowings = await db.Borrowings.AsNoTracking()
            .Where(x => x.DeletedAt == null)
            .OrderByDescending(x => x.BorrowDate).ThenBy(x => x.Id)
            .Take(6)
            .Select(x => new AdminDashboardRecentBorrowingDto
            {
                Id = x.Id,
                Borrower = x.User != null ? x.User.FullName : "Không xác định",
                BookTitle = x.Details.OrderBy(d => d.Id)
                    .Select(d => d.BookCopy.Book != null ? d.BookCopy.Book.Title : "Không xác định")
                    .FirstOrDefault() ?? "Chưa có bản sách",
                BorrowDate = x.BorrowDate,
                DueDate = x.DueDate,
                Status = x.Status ?? "Unknown"
            })
            .ToListAsync(cancellationToken);

        var popularBooks = await db.BorrowingDetails.AsNoTracking()
            .Where(x => x.Borrowing.DeletedAt == null &&
                x.BookCopy.Book != null && x.BookCopy.Book.DeletedAt == null)
            .GroupBy(x => x.BookCopy.Book!.Title)
            .Select(g => new AdminDashboardPopularBookDto
            {
                Title = g.Key,
                BorrowCount = g.Count()
            })
            .OrderByDescending(x => x.BorrowCount).ThenBy(x => x.Title)
            .Take(5)
            .ToListAsync(cancellationToken);

        var result = new AdminDashboardResponseDto
        {
            Year = selectedYear,
            GeneratedAt = now,
            Metrics = metrics,
            Monthly = Enumerable.Range(1, 12).Select(month => new AdminDashboardMonthlyDto
            {
                Month = month,
                Borrowings = loanCounts.GetValueOrDefault(month),
                NewMembers = memberCounts.GetValueOrDefault(month),
                Revenue = revenueByMonth.GetValueOrDefault(month)
            }).ToList(),
            OverdueItems = overdueItems.Select(x => new AdminDashboardOverdueDto
            {
                Id = x.Id,
                BookTitle = x.BookTitle,
                Borrower = x.Borrower,
                DueDate = x.DueDate,
                DaysOverdue = today.DayNumber - x.DueDate.DayNumber
            }).ToList(),
            RecentBorrowings = recentBorrowings,
            PopularBooks = popularBooks
        };
        return Ok(result);
    }
}
