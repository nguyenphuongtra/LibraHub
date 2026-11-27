using LibraryManagementSystem_BE.DTOs.Dashboard;

namespace LibraryManagementSystem_BE.Services.AdminDashboard;

public interface IAdminDashboardService
{
    Task<AdminDashboardResponseDto> GetAsync(int? year, CancellationToken cancellationToken);
}