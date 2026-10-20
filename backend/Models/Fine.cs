using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace LibraryManagementSystem_BE.Models;

public class Fine
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BorrowingDetailId { get; set; }
    [Required, Column(TypeName = "varchar(20)")] public string FineType { get; set; } = "";
    [Column(TypeName = "decimal(10,2)")] public decimal Amount { get; set; }
    [MaxLength(255)] public string? Reason { get; set; }
    [Required, Column(TypeName = "varchar(20)")] public string Status { get; set; } = "Unpaid";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
    [JsonIgnore] public BorrowingDetail BorrowingDetail { get; set; } = null!;
    [JsonIgnore] public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}
