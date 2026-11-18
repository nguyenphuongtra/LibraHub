using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddRenewalRequests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "RenewalCount",
                table: "BorrowingDetails",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "RenewalRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BorrowingDetailId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OriginalDueDate = table.Column<DateOnly>(type: "date", nullable: false),
                    RequestedDueDate = table.Column<DateOnly>(type: "date", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    RequestedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReviewedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    ReviewedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RejectionReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RenewalRequests", x => x.Id);
                    table.CheckConstraint("CK_RenewalRequests_Dates", "[RequestedDueDate] > [OriginalDueDate]");
                    table.CheckConstraint("CK_RenewalRequests_Review", "([Status] = 'Pending' AND [ReviewedBy] IS NULL AND [ReviewedAt] IS NULL AND [RejectionReason] IS NULL) OR ([Status] = 'Approved' AND [ReviewedBy] IS NOT NULL AND [ReviewedAt] IS NOT NULL AND [RejectionReason] IS NULL) OR ([Status] = 'Rejected' AND [ReviewedBy] IS NOT NULL AND [ReviewedAt] IS NOT NULL AND LEN(LTRIM(RTRIM([RejectionReason]))) > 0 AND [RejectionReason] IS NOT NULL)");
                    table.CheckConstraint("CK_RenewalRequests_Status", "[Status] IN ('Pending', 'Approved', 'Rejected')");
                    table.ForeignKey(
                        name: "FK_RenewalRequests_BorrowingDetails_BorrowingDetailId",
                        column: x => x.BorrowingDetailId,
                        principalTable: "BorrowingDetails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RenewalRequests_Users_ReviewedBy",
                        column: x => x.ReviewedBy,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.AddCheckConstraint(
                name: "CK_BorrowingDetails_RenewalCount",
                table: "BorrowingDetails",
                sql: "[RenewalCount] >= 0");

            migrationBuilder.CreateIndex(
                name: "IX_RenewalRequests_BorrowingDetailId",
                table: "RenewalRequests",
                column: "BorrowingDetailId",
                unique: true,
                filter: "[Status] = 'Pending'");

            migrationBuilder.CreateIndex(
                name: "IX_RenewalRequests_ReviewedBy",
                table: "RenewalRequests",
                column: "ReviewedBy");

            migrationBuilder.CreateIndex(
                name: "IX_RenewalRequests_Status_RequestedAt",
                table: "RenewalRequests",
                columns: new[] { "Status", "RequestedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RenewalRequests");

            migrationBuilder.DropCheckConstraint(
                name: "CK_BorrowingDetails_RenewalCount",
                table: "BorrowingDetails");

            migrationBuilder.DropColumn(
                name: "RenewalCount",
                table: "BorrowingDetails");
        }
    }
}
