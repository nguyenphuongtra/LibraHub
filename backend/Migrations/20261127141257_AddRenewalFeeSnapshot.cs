using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddRenewalFeeSnapshot : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "RenewalFeeAmount",
                table: "RenewalRequests",
                type: "decimal(10,2)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<Guid>(
                name: "RenewalFeePolicyId",
                table: "RenewalRequests",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_RenewalRequests_RenewalFeePolicyId",
                table: "RenewalRequests",
                column: "RenewalFeePolicyId");

            migrationBuilder.AddForeignKey(
                name: "FK_RenewalRequests_FinePolicies_RenewalFeePolicyId",
                table: "RenewalRequests",
                column: "RenewalFeePolicyId",
                principalTable: "FinePolicies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RenewalRequests_FinePolicies_RenewalFeePolicyId",
                table: "RenewalRequests");

            migrationBuilder.DropIndex(
                name: "IX_RenewalRequests_RenewalFeePolicyId",
                table: "RenewalRequests");

            migrationBuilder.DropColumn(
                name: "RenewalFeeAmount",
                table: "RenewalRequests");

            migrationBuilder.DropColumn(
                name: "RenewalFeePolicyId",
                table: "RenewalRequests");
        }
    }
}
