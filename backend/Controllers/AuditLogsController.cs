using System.Security.Claims;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services.AuditLogs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers;

[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AuditLogsController(IAuditLogService service) : FinanceControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? userId = null,
        string? entityName = null, Guid? entityId = null, string? action = null, DateTime? from = null, DateTime? to = null,
        CancellationToken cancellationToken = default)
    {
        return Ok(await service.GetAllAsync(pagination, userId, entityName, entityId, action, from, to, cancellationToken));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken) =>
        Ok(await service.GetByIdAsync(id, cancellationToken));
}
