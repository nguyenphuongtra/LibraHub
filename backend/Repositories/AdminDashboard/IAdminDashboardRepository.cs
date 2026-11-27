using LibraryManagementSystem_BE.DTOs.Dashboard;

namespace LibraryManagementSystem_BE.Repositories.AdminDashboard;

public interface IAdminDashboardRepository
{
    Task<AdminDashboardMetricsDto> GetMetricsAsync(DateOnly today, CancellationToken cancellationToken);
    Task<(decimal AssessableFines, decimal SettledFines)> GetFineTotalsAsync(CancellationToken cancellationToken);
    Task<Dictionary<int, int>> GetBorrowingCountsByMonthAsync(int year, CancellationToken cancellationToken);
    Task<Dictionary<int, int>> GetMemberCountsByMonthAsync(int year, CancellationToken cancellationToken);
    Task<Dictionary<int, decimal>> GetRevenueByMonthAsync(int year, CancellationToken cancellationToken);
    Task<List<AdminDashboardOverdueDto>> GetOverdueItemsAsync(DateOnly today, CancellationToken cancellationToken);
    Task<List<AdminDashboardRecentBorrowingDto>> GetRecentBorrowingsAsync(CancellationToken cancellationToken);
    Task<List<AdminDashboardPopularBookDto>> GetPopularBooksAsync(CancellationToken cancellationToken);
}