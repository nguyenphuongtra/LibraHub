using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace LibraryManagementSystem_BE.Models;

public class FinePolicy
{
    public Guid Id { get; set; } = Guid.NewGuid();
    [Required, Column(TypeName = "varchar(20)")] public string FineType { get; set; } = "";
    public Guid MembershipId { get; set; }
    [Column(TypeName = "decimal(10,2)")] public decimal AmountPerDay { get; set; }
    [Column(TypeName = "decimal(10,2)")] public decimal FixedAmount { get; set; }
    public DateOnly EffectiveFrom { get; set; }
    public DateOnly? EffectiveTo { get; set; }
    public bool Status { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
    [JsonIgnore] public Membership Membership { get; set; } = null!;
}
