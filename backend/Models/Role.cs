using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.Models
{
    public class Role
    {
        [Key]
        public Guid Id { get; set; } 

        [Required]
        [MaxLength(50)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? Description { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        public DateTime? DeletedAt { get; set; }

        public ICollection<User>? Users { get; set; } = new List<User>();
    }
}
