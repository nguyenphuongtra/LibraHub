using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Dashboard;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Repositories.AdminDashboard;

public sealed class AdminDashboardRepository(ApplicationDbContext db) : IAdminDashboardRepository
{
    public async Task<AdminDashboardMetricsDto> GetMetricsAsync(DateOnly today, CancellationToken cancellationToken) => new()
    {
        TotalBooks = await db.Books.AsNoTracking().CountAsync(x => x.DeletedAt == null, cancellationToken),
        TotalCopies = await db.BookCopies.AsNoTracking().CountAsync(x => x.DeletedAt == null, cancellationToken),
        TotalMembers = await db.Users.AsNoTracking().CountAsync(x => x.DeletedAt == null &&
            x.Role != null && x.Role.Name == "Member", cancellationToken),
        ActiveLoans = await db.BorrowingDetails.AsNoTracking().CountAsync(x => x.ReturnDate == null &&
            x.Borrowing.DeletedAt == null, cancellationToken),
        OverdueCopies = await db.BorrowingDetails.AsNoTracking().CountAsync(x => x.ReturnDate == null &&
            x.DueDate < today && x.Borrowing.DeletedAt == null, cancellationToken),
        PendingReservations = await db.Reservations.AsNoTracking().CountAsync(x =>
            x.DeletedAt == null && x.Status == "Pending", cancellationToken),
        AvailableCopies = await db.BookCopies.AsNoTracking().CountAsync(x =>
            x.DeletedAt == null && x.Status == "Available", cancellationToken),
        TotalRevenue = await db.Payments.AsNoTracking()
            .Where(x => x.Status == "Completed" && x.Fine.DeletedAt == null)
            .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m
    };

    public async Task<(decimal AssessableFines, decimal SettledFines)> GetFineTotalsAsync(CancellationToken cancellationToken)
    {
        var assessableFines = await db.Fines.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.Status != "Waived")
            .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m;
        var settledFines = await db.Payments.AsNoTracking()
            .Where(x => x.Status == "Completed" && x.Fine.DeletedAt == null && x.Fine.Status != "Waived")
            .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0m;
        return (assessableFines, settledFines);
    }

    public async Task<Dictionary<int, int>> GetBorrowingCountsByMonthAsync(int year, CancellationToken cancellationToken) =>
        await db.Borrowings.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.BorrowDate.Year == year)
            .GroupBy(x => x.BorrowDate.Month)
            .Select(group => new { Month = group.Key, Count = group.Count() })
            .ToDictionaryAsync(x => x.Month, x => x.Count, cancellationToken);

    public async Task<Dictionary<int, int>> GetMemberCountsByMonthAsync(int year, CancellationToken cancellationToken) =>
        await db.Users.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.Role != null && x.Role.Name == "Member" && x.CreatedAt.Year == year)
            .GroupBy(x => x.CreatedAt.Month)
            .Select(group => new { Month = group.Key, Count = group.Count() })
            .ToDictionaryAsync(x => x.Month, x => x.Count, cancellationToken);

    public async Task<Dictionary<int, decimal>> GetRevenueByMonthAsync(int year, CancellationToken cancellationToken) =>
        await db.Payments.AsNoTracking()
            .Where(x => x.Status == "Completed" && x.Fine.DeletedAt == null && x.PaymentDate.Year == year)
            .GroupBy(x => x.PaymentDate.Month)
            .Select(group => new { Month = group.Key, Amount = group.Sum(x => x.Amount) })
            .ToDictionaryAsync(x => x.Month, x => x.Amount, cancellationToken);

    public async Task<List<AdminDashboardOverdueDto>> GetOverdueItemsAsync(DateOnly today, CancellationToken cancellationToken) =>
        await db.BorrowingDetails.AsNoTracking()
            .Where(x => x.ReturnDate == null && x.DueDate < today && x.Borrowing.DeletedAt == null)
            .OrderBy(x => x.DueDate).ThenBy(x => x.Id).Take(5)
            .Select(x => new AdminDashboardOverdueDto
            {
                Id = x.Id,
                BookTitle = x.BookCopy.Book != null ? x.BookCopy.Book.Title : "Không xác định",
                Borrower = x.Borrowing.User != null ? x.Borrowing.User.FullName : "Không xác định",
                DueDate = x.DueDate
            }).ToListAsync(cancellationToken);

    public async Task<List<AdminDashboardRecentBorrowingDto>> GetRecentBorrowingsAsync(CancellationToken cancellationToken) =>
        await db.Borrowings.AsNoTracking()
            .Where(x => x.DeletedAt == null)
            .OrderByDescending(x => x.BorrowDate).ThenBy(x => x.Id).Take(6)
            .Select(x => new AdminDashboardRecentBorrowingDto
            {
                Id = x.Id,
                Borrower = x.User != null ? x.User.FullName : "Không xác định",
                BookTitle = x.Details.OrderBy(detail => detail.Id)
                    .Select(detail => detail.BookCopy.Book != null ? detail.BookCopy.Book.Title : "Không xác định")
                    .FirstOrDefault() ?? "Chưa có bản sách",
                BorrowDate = x.BorrowDate,
                DueDate = x.DueDate,
                Status = x.Status ?? "Unknown"
            }).ToListAsync(cancellationToken);

    public async Task<List<AdminDashboardPopularBookDto>> GetPopularBooksAsync(CancellationToken cancellationToken) =>
        await db.BorrowingDetails.AsNoTracking()
            .Where(x => x.Borrowing.DeletedAt == null && x.BookCopy.Book != null && x.BookCopy.Book.DeletedAt == null)
            .GroupBy(x => x.BookCopy.Book!.Title)
            .Select(group => new AdminDashboardPopularBookDto { Title = group.Key, BorrowCount = group.Count() })
            .OrderByDescending(x => x.BorrowCount).ThenBy(x => x.Title).Take(5)
            .ToListAsync(cancellationToken);
}