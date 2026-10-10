using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem_BE.DTOs.Roles
{
    public class AssignUserRoleDto
    {
        [Required]
        public Guid RoleId { get; set; }
    }
}