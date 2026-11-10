namespace LibraryManagementSystem_BE.DTOs.Dashboard;

public sealed class AdminDashboardResponseDto
{
    public int Year { get; set; }
    public DateTime GeneratedAt { get; set; }
    public AdminDashboardMetricsDto Metrics { get; set; } = new();
    public List<AdminDashboardMonthlyDto> Monthly { get; set; } = new();
    public List<AdminDashboardOverdueDto> OverdueItems { get; set; } = new();
    public List<AdminDashboardRecentBorrowingDto> RecentBorrowings { get; set; } = new();
    public List<AdminDashboardPopularBookDto> PopularBooks { get; set; } = new();
}

public sealed class AdminDashboardMetricsDto
{
    public int TotalBooks { get; set; }
    public int TotalCopies { get; set; }
    public int TotalMembers { get; set; }
    public int ActiveLoans { get; set; }
    public int OverdueCopies { get; set; }
    public int PendingReservations { get; set; }
    public int AvailableCopies { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal OutstandingFines { get; set; }
}

public sealed class AdminDashboardMonthlyDto
{
    public int Month { get; set; }
    public int Borrowings { get; set; }
    public int NewMembers { get; set; }
    public decimal Revenue { get; set; }
}

public sealed class AdminDashboardOverdueDto
{
    public Guid Id { get; set; }
    public string BookTitle { get; set; } = "";
    public string Borrower { get; set; } = "";
    public DateOnly DueDate { get; set; }
    public int DaysOverdue { get; set; }
}

public sealed class AdminDashboardRecentBorrowingDto
{
    public Guid Id { get; set; }
    public string Borrower { get; set; } = "";
    public string BookTitle { get; set; } = "";
    public DateTime BorrowDate { get; set; }
    public DateOnly? DueDate { get; set; }
    public string Status { get; set; } = "";
}

public sealed class AdminDashboardPopularBookDto
{
    public string Title { get; set; } = "";
    public int BorrowCount { get; set; }
}
