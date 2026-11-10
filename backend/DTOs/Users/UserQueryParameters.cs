using LibraryManagementSystem_BE.DTOs.Common;

namespace LibraryManagementSystem_BE.DTOs.Users;

public class UserQueryParameters : PaginationQuery
{
    public bool? IsActive { get; set; }
}