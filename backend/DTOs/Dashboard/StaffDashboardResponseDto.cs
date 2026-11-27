namespace LibraryManagementSystem_BE.DTOs.Dashboard;

public sealed class StaffDashboardResponseDto
{
    public DateTime GeneratedAt { get; set; }
    public int BorrowingsToday { get; set; }
    public int ReturnsToday { get; set; }
    public int ActiveBorrowings { get; set; }
    public int OverdueCopies { get; set; }
    public int PendingRenewals { get; set; }
    public int WaitingReservations { get; set; }
    public int ReadyForPickupReservations { get; set; }
    public List<StaffDashboardRecentActivityDto> RecentActivities { get; set; } = new();
}

public sealed class StaffDashboardRecentActivityDto
{
    public string ActivityType { get; set; } = "";
    public string Description { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public Guid RelatedId { get; set; }
    public string? RelatedUserName { get; set; }
    public string? RelatedBookTitle { get; set; }
}
