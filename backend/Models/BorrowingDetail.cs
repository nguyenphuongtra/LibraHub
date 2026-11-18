using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Models;

public class BorrowingDetail
{
    public ICollection<FineAssessment> FineAssessments { get; set; } = new List<FineAssessment>();
    public Guid Id { get; set; }
    public Guid BorrowingId { get; set; }
    public Guid BookCopyId { get; set; }
    public int RenewalCount { get; set; }
    public DateOnly DueDate { get; set; }
    public DateTime? ReturnDate { get; set; }
    public Guid? ReturnedBy { get; set; }
    [MaxLength(20)] public string? ConditionOnBorrow { get; set; }
    [MaxLength(20)] public string? ConditionOnReturn { get; set; }
    [MaxLength(500)] public string? ReturnNote { get; set; }
    public Borrowing Borrowing { get; set; } = null!;
    public BookCopies BookCopy { get; set; } = null!;
    public User? ReturnedByUser { get; set; }
}
