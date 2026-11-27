using LibraryManagementSystem_BE.DTOs.Dashboard;

namespace LibraryManagementSystem_BE.Services.StaffDashboard;

public interface IStaffDashboardService
{
    Task<StaffDashboardResponseDto> GetAsync(CancellationToken cancellationToken);
}