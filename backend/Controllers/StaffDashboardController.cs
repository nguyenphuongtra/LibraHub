using LibraryManagementSystem_BE.DTOs.Dashboard;
using LibraryManagementSystem_BE.Services.StaffDashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers;

[ApiController]
[Authorize(Roles = "Admin,Librarian")]
[Route("api/staff/dashboard")]
public sealed class StaffDashboardController(IStaffDashboardService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<StaffDashboardResponseDto>> Get(CancellationToken cancellationToken)
    {
        return Ok(await service.GetAsync(cancellationToken));
    }
}
