using System.Security.Claims;
using LibraryManagementSystem_BE.DTOs.Borrowings;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using LibraryManagementSystem_BE.Services.Finance;

namespace LibraryManagementSystem_BE.Controllers;

[ApiController]
[Authorize(Roles = "Admin,Librarian,Member")]
[Route("api/[controller]")]
[BorrowingErrors]
public class BorrowingsController : ControllerBase
{
    private readonly IBorrowingService _service;
    private readonly VnPayService _vnPay;
    public BorrowingsController(IBorrowingService service, VnPayService vnPay) { _service = service; _vnPay = vnPay; }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid? userId,
        [FromQuery] PaginationQuery pagination)
    {
        if (User.IsInRole("Member")) userId = CurrentUserId();
        var result = await _service.GetAllAsync(userId, pagination.PageNumber, pagination.PageSize);
        return Ok(PaginationResult.Create(result.Items, result.Total, pagination));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await _service.GetByIdAsync(id);
        if (result == null) return NotFound(new { message = "Borrowing record not found." });
        if (User.IsInRole("Member") && result.UserId != CurrentUserId()) return Forbid();
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Create(BorrowingCreateDto dto)
    {
        dto.LibrarianId = CurrentUserId();
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, new { data = result });
    }

    [HttpPost("{id:guid}/copies/{bookCopyId:guid}/return")]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Return(Guid id, Guid bookCopyId, BorrowingReturnDto dto) =>
        Ok(new { data = await _service.ReturnAsync(id, bookCopyId, CurrentUserId(), dto) });

    [HttpPost("{id:guid}/copies/{bookCopyId:guid}/return/vnpay")]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> StartVnPayReturn(Guid id, Guid bookCopyId, BorrowingReturnDto dto)
    {
        var (paymentId, amount) = await _service.StartVnPayReturnAsync(id, bookCopyId, CurrentUserId(), dto);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
        return Ok(new { paymentId, paymentUrl = _vnPay.CreatePaymentUrl(paymentId, amount, ip) });
    }

    [HttpPost("{id:guid}/return-preview")]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> PreviewReturn(Guid id, BorrowingReturnPreviewRequest request) =>
        Ok(await _service.PreviewReturnAsync(id, request));

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Update(Guid id, BorrowingUpdateDto dto) =>
        Ok(new { data = await _service.UpdateAsync(id, dto) });

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin,Librarian")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await _service.DeleteAsync(id);
        return NoContent();
    }

    private Guid CurrentUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

// Map expected failures without exposing database details to clients.
public sealed class BorrowingErrorsAttribute : ExceptionFilterAttribute
{
    public override void OnException(ExceptionContext context)
    {
        var exception = context.Exception;
        var sql = exception as SqlException ?? exception.InnerException as SqlException;
        var status = exception switch
        {
            KeyNotFoundException => 404,
            ArgumentException => 400,
            InvalidOperationException => 409,
            DbUpdateConcurrencyException => 409,
            _ when sql?.Number is 1205 or 2601 or 2627 => 409,
            _ => 0
        };
        if (status == 0) return;
        var message = exception is DbUpdateException || sql != null
            ? "Data changed concurrently. Reload and retry the operation." : exception.Message;
        context.Result = new ObjectResult(new { message }) { StatusCode = status };
        context.ExceptionHandled = true;
    }
}
