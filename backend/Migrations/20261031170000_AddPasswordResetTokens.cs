
using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace LibraryManagementSystem_BE.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261031170000_AddPasswordResetTokens")]
public partial class AddPasswordResetTokens : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // PasswordResetTokens was already created
        // by migration SyncLatestModels.
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Do not drop PasswordResetTokens because
        // it belongs to SyncLatestModels.
    }
}
