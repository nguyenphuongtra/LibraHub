using System.Security.Claims;
using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.DTOs.Finance;
using LibraryManagementSystem_BE.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Controllers;

[ApiController]
[BorrowingErrors]
[Authorize(Roles = "Admin,Librarian,Member")]
public abstract class FinanceControllerBase : ControllerBase
{
    protected Guid? ReaderScope(Guid? userId = null) => User.IsInRole("Member")
        ? Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!) : userId;
    protected static void ValidatePage(int page, int pageSize)
    {
        if (page < 1 || page > 1000000 || pageSize < 1 || pageSize > 100)
            throw new ArgumentException("Page must be 1..1000000; pageSize must be 1..100.");
    }
}
