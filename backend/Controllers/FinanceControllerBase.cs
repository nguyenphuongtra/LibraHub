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
}
