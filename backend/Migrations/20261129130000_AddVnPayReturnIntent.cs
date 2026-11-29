using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261129130000_AddVnPayReturnIntent")]
public partial class AddVnPayReturnIntent : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "VnPayReturnIntents",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                PaymentId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                BorrowingDetailId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                LibrarianId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                Condition = table.Column<string>(type: "varchar(20)", nullable: false),
                Note = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                FineIdsJson = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                Amount = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                Status = table.Column<string>(type: "varchar(20)", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_VnPayReturnIntents", x => x.Id);
                table.ForeignKey("FK_VnPayReturnIntents_BorrowingDetails_BorrowingDetailId", x => x.BorrowingDetailId, "BorrowingDetails", "Id", onDelete: ReferentialAction.Restrict);
                table.ForeignKey("FK_VnPayReturnIntents_Payments_PaymentId", x => x.PaymentId, "Payments", "Id", onDelete: ReferentialAction.Restrict);
                table.ForeignKey("FK_VnPayReturnIntents_Users_LibrarianId", x => x.LibrarianId, "Users", "Id", onDelete: ReferentialAction.Restrict);
            });
        migrationBuilder.CreateIndex("IX_VnPayReturnIntents_BorrowingDetailId_Status", "VnPayReturnIntents", new[] { "BorrowingDetailId", "Status" });
        migrationBuilder.CreateIndex("IX_VnPayReturnIntents_LibrarianId", "VnPayReturnIntents", "LibrarianId");
        migrationBuilder.CreateIndex("IX_VnPayReturnIntents_PaymentId", "VnPayReturnIntents", "PaymentId", unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable("VnPayReturnIntents");
}
