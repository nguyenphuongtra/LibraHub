using LibraryManagementSystem_BE.DTOs.Dashboard;

namespace LibraryManagementSystem_BE.Repositories.StaffDashboard;

public interface IStaffDashboardRepository
{
    Task<StaffDashboardResponseDto> GetMetricsAsync(DateTime dayStartUtc, DateTime nextDayStartUtc,
        DateOnly today, CancellationToken cancellationToken);
    Task<List<StaffDashboardRecentActivityDto>> GetRecentBorrowingsAsync(CancellationToken cancellationToken);
    Task<List<StaffDashboardRecentActivityDto>> GetRecentReturnsAsync(CancellationToken cancellationToken);
    Task<List<StaffDashboardRecentActivityDto>> GetRecentRenewalRequestsAsync(CancellationToken cancellationToken);
    Task<List<StaffDashboardRecentActivityDto>> GetRecentRenewalReviewsAsync(CancellationToken cancellationToken);
    Task<List<StaffDashboardRecentActivityDto>> GetRecentReservationsAsync(CancellationToken cancellationToken);
}