using LibraryManagementSystem_BE.DTOs.Dashboard;
using LibraryManagementSystem_BE.Repositories.StaffDashboard;

namespace LibraryManagementSystem_BE.Services.StaffDashboard;

public sealed class StaffDashboardService(IStaffDashboardRepository repository) : IStaffDashboardService
{
    private const string VietnamTimeZoneId = "Asia/Ho_Chi_Minh";

    public async Task<StaffDashboardResponseDto> GetAsync(CancellationToken cancellationToken)
    {
        var nowUtc = DateTime.UtcNow;
        var timeZone = TimeZoneInfo.FindSystemTimeZoneById(VietnamTimeZoneId);
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(nowUtc, timeZone));
        var dayStartUtc = ToUtc(today, timeZone);
        var nextDayStartUtc = ToUtc(today.AddDays(1), timeZone);

        var response = await repository.GetMetricsAsync(dayStartUtc, nextDayStartUtc, today, cancellationToken);
        var activities = new List<StaffDashboardRecentActivityDto>();
        activities.AddRange(await repository.GetRecentBorrowingsAsync(cancellationToken));
        activities.AddRange(await repository.GetRecentReturnsAsync(cancellationToken));
        activities.AddRange(await repository.GetRecentRenewalRequestsAsync(cancellationToken));
        activities.AddRange(await repository.GetRecentRenewalReviewsAsync(cancellationToken));
        activities.AddRange(await repository.GetRecentReservationsAsync(cancellationToken));

        response.GeneratedAt = nowUtc;
        response.RecentActivities = activities.OrderByDescending(activity => activity.CreatedAt)
            .ThenByDescending(activity => activity.RelatedId).Take(12).ToList();
        return response;
    }

    private static DateTime ToUtc(DateOnly localDate, TimeZoneInfo timeZone) =>
        TimeZoneInfo.ConvertTimeToUtc(
            DateTime.SpecifyKind(localDate.ToDateTime(TimeOnly.MinValue), DateTimeKind.Unspecified), timeZone);
}