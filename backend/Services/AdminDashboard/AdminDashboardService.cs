using LibraryManagementSystem_BE.DTOs.Dashboard;
using LibraryManagementSystem_BE.Repositories.AdminDashboard;

namespace LibraryManagementSystem_BE.Services.AdminDashboard;

public sealed class AdminDashboardService(IAdminDashboardRepository repository) : IAdminDashboardService
{
    public async Task<AdminDashboardResponseDto> GetAsync(int? year, CancellationToken cancellationToken)
    {
        var selectedYear = year ?? DateTime.UtcNow.Year;
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var metrics = await repository.GetMetricsAsync(today, cancellationToken);
        var (assessableFines, settledFines) = await repository.GetFineTotalsAsync(cancellationToken);
        metrics.OutstandingFines = Math.Max(0m, assessableFines - settledFines);

        var borrowingCounts = await repository.GetBorrowingCountsByMonthAsync(selectedYear, cancellationToken);
        var memberCounts = await repository.GetMemberCountsByMonthAsync(selectedYear, cancellationToken);
        var revenueByMonth = await repository.GetRevenueByMonthAsync(selectedYear, cancellationToken);
        var overdueItems = await repository.GetOverdueItemsAsync(today, cancellationToken);
        foreach (var item in overdueItems)
            item.DaysOverdue = today.DayNumber - item.DueDate.DayNumber;

        return new AdminDashboardResponseDto
        {
            Year = selectedYear,
            GeneratedAt = now,
            Metrics = metrics,
            Monthly = Enumerable.Range(1, 12).Select(month => new AdminDashboardMonthlyDto
            {
                Month = month,
                Borrowings = borrowingCounts.GetValueOrDefault(month),
                NewMembers = memberCounts.GetValueOrDefault(month),
                Revenue = revenueByMonth.GetValueOrDefault(month)
            }).ToList(),
            OverdueItems = overdueItems,
            RecentBorrowings = await repository.GetRecentBorrowingsAsync(cancellationToken),
            PopularBooks = await repository.GetPopularBooksAsync(cancellationToken)
        };
    }
}