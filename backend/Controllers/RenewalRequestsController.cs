using System.Security.Claims;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.DTOs.Renewals;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers;

[ApiController]
[Authorize(Roles = "Member,Librarian,Admin")]
[Route("api/[controller]")]
[BorrowingErrors]
public class RenewalRequestsController(RenewalService service) : ControllerBase
{
    private Guid UserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private Guid? Scope(Guid? userId = null) => User.IsInRole("Member") ? UserId() : userId;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PaginationQuery pagination, Guid? userId = null,
        Guid? borrowingDetailId = null, string? status = null)
    {
        var result = await service.GetAllAsync(Scope(userId), borrowingDetailId, status, pagination.PageNumber, pagination.PageSize);
        return Ok(PaginationResult.Create(result.Items, result.Total, pagination));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) => Ok(await service.GetAsync(id, Scope()));

    [HttpGet("fee-preview/{borrowingDetailId:guid}")]
    [Authorize(Roles = "Member")]
    public async Task<IActionResult> FeePreview(Guid borrowingDetailId) =>
        Ok(await service.GetFeePreviewAsync(UserId(), borrowingDetailId));

    [HttpPost]
    [Authorize(Roles = "Member")]
    public async Task<IActionResult> Create(RenewalCreateDto dto)
    {
        var result = await service.CreateAsync(UserId(), dto);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, new { data = result });
    }

    [HttpPost("{id:guid}/review")]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Review(Guid id, RenewalReviewDto dto) =>
        Ok(new { data = await service.ReviewAsync(id, UserId(), dto) });
}
