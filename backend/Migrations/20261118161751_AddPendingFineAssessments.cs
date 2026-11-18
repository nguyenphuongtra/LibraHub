using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddPendingFineAssessments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "FineAssessments",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BorrowingDetailId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FineType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    MembershipId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    AssessmentDate = table.Column<DateOnly>(type: "date", nullable: false),
                    OverdueDays = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    FineId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FineAssessments", x => x.Id);
                    table.CheckConstraint("CK_FineAssessments_OverdueDays", "[OverdueDays] >= 0");
                    table.CheckConstraint("CK_FineAssessments_Result", "([Status] = 'Assessed' AND [FineId] IS NOT NULL) OR ([Status] IN ('Pending', 'NoCharge') AND [FineId] IS NULL)");
                    table.CheckConstraint("CK_FineAssessments_Status", "[Status] IN ('Pending', 'Assessed', 'NoCharge')");
                    table.CheckConstraint("CK_FineAssessments_Type", "[FineType] IN ('Overdue', 'Damaged', 'Lost')");
                    table.ForeignKey(
                        name: "FK_FineAssessments_BorrowingDetails_BorrowingDetailId",
                        column: x => x.BorrowingDetailId,
                        principalTable: "BorrowingDetails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_FineAssessments_Fines_FineId",
                        column: x => x.FineId,
                        principalTable: "Fines",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_FineAssessments_Memberships_MembershipId",
                        column: x => x.MembershipId,
                        principalTable: "Memberships",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_FineAssessments_BorrowingDetailId_FineType",
                table: "FineAssessments",
                columns: new[] { "BorrowingDetailId", "FineType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FineAssessments_FineId",
                table: "FineAssessments",
                column: "FineId");

            migrationBuilder.CreateIndex(
                name: "IX_FineAssessments_MembershipId",
                table: "FineAssessments",
                column: "MembershipId");

            migrationBuilder.CreateIndex(
                name: "IX_FineAssessments_Status_CreatedAt",
                table: "FineAssessments",
                columns: new[] { "Status", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FineAssessments");
        }
    }
}
