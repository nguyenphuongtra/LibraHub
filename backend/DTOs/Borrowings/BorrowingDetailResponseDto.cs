namespace LibraryManagementSystem_BE.DTOs.Borrowings;

public class BorrowingDetailResponseDto
{
    public List<Guid> PendingFineAssessmentIds { get; set; } = new();
    public Guid Id { get; set; }
    public Guid BookCopyId { get; set; }
    public Guid BookId { get; set; }
    public string? BookTitle { get; set; }
    public string? CoverImageUrl { get; set; }
    public string? CopyCode { get; set; }
    public int RenewalCount { get; set; }
    public DateOnly DueDate { get; set; }
    public DateTime? ReturnDate { get; set; }
    public Guid? ReturnedBy { get; set; }
    public string? ConditionOnBorrow { get; set; }
    public string? ConditionOnReturn { get; set; }
    public string? ReturnNote { get; set; }
}
