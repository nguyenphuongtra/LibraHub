using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    public partial class InventoryWorkflowRules : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(name: "PublisherId", table: "Books", type: "uniqueidentifier", nullable: true, oldClrType: typeof(Guid), oldType: "uniqueidentifier");
            migrationBuilder.AddColumn<string>(name: "Status", table: "ImportReceipts", type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "Draft");
            migrationBuilder.Sql("UPDATE BookCopies SET CopyCode = CONCAT('LEGACY-', REPLACE(CONVERT(varchar(36), Id), '-', '')) WHERE CopyCode IS NULL OR LTRIM(RTRIM(CopyCode)) = '';");
            migrationBuilder.DropIndex(name: "IX_BookCopies_CopyCode", table: "BookCopies");
            migrationBuilder.AlterColumn<string>(name: "CopyCode", table: "BookCopies", type: "varchar(50)", maxLength: 50, nullable: false, oldClrType: typeof(string), oldType: "varchar(50)", oldMaxLength: 50, oldNullable: true);
            migrationBuilder.CreateIndex(name: "IX_BookCopies_CopyCode", table: "BookCopies", column: "CopyCode", unique: true, filter: "[CopyCode] IS NOT NULL");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "IX_BookCopies_CopyCode", table: "BookCopies");
            migrationBuilder.AlterColumn<string>(name: "CopyCode", table: "BookCopies", type: "varchar(50)", maxLength: 50, nullable: true, oldClrType: typeof(string), oldType: "varchar(50)", oldMaxLength: 50);
            migrationBuilder.CreateIndex(name: "IX_BookCopies_CopyCode", table: "BookCopies", column: "CopyCode", unique: true, filter: "[CopyCode] IS NOT NULL");
            migrationBuilder.DropColumn(name: "Status", table: "ImportReceipts");
            migrationBuilder.AlterColumn<Guid>(name: "PublisherId", table: "Books", type: "uniqueidentifier", nullable: false, defaultValue: Guid.Empty, oldClrType: typeof(Guid), oldType: "uniqueidentifier", oldNullable: true);
        }
    }
}
