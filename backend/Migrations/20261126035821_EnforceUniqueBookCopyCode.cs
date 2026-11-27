using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class EnforceUniqueBookCopyCode : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_BookCopies_CopyCode",
                table: "BookCopies",
                column: "CopyCode",
                unique: true,
                filter: "[CopyCode] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_BookCopies_CopyCode",
                table: "BookCopies");
        }
    }
}
