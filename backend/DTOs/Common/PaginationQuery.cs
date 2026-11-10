using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.DTOs.Common;

public class PaginationQuery
{
    private const int MaxPageSize = 50;
    private int _pageSize = 10;

    [Range(1, 1000000)]
    public int PageNumber { get; set; } = 1;

    [Range(1, MaxPageSize)]
    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = Math.Min(value, MaxPageSize);
    }

    [FromQuery(Name = "page")]
    public int? Page
    {
        get => null;
        set
        {
            if (value.HasValue)
                PageNumber = value.Value;
        }
    }

    public string? SearchTerm { get; set; }
    public string? Role { get; set; }
    public string? SortBy { get; set; }
    public bool IsDescending { get; set; } = false;
}