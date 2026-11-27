using System.ComponentModel.DataAnnotations;
using LibraryManagementSystem_BE.DTOs.Dashboard;
using LibraryManagementSystem_BE.Services.AdminDashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/dashboard")]
public sealed class AdminDashboardController(IAdminDashboardService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AdminDashboardResponseDto>> Get(
        [FromQuery, Range(2020, 2100)] int? year = null,
        CancellationToken cancellationToken = default)
    {
        return Ok(await service.GetAsync(year, cancellationToken));
    }
}
