using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddReservationFifo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Reservations_BookId",
                table: "Reservations");

            migrationBuilder.AddColumn<Guid>(
                name: "BookCopyId",
                table: "Reservations",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PickupExpiresAt",
                table: "Reservations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Reservations",
                type: "rowversion",
                rowVersion: true,
                nullable: false,
                defaultValue: new byte[0]);

            // Retain the earliest active request per member, then repair old duplicate
            // queue numbers deterministically before creating the unique indexes.
            migrationBuilder.Sql("""
                ;WITH duplicates AS (
                    SELECT *, ROW_NUMBER() OVER (
                        PARTITION BY BookId, UserId ORDER BY ReservationDate, CreatedAt, Id) AS rn
                    FROM Reservations WHERE DeletedAt IS NULL AND Status IN ('Waiting', 'ReadyForPickup')
                )
                UPDATE duplicates SET Status = 'Cancelled', QueuePosition = NULL,
                    UpdatedAt = SYSUTCDATETIME() WHERE rn > 1;
                -- Legacy records have no concrete copy binding or precise hold deadline.
                UPDATE Reservations SET Status = 'Waiting', ExpiredDate = NULL
                    WHERE DeletedAt IS NULL AND Status = 'ReadyForPickup';
                ;WITH queue AS (
                    SELECT *, ROW_NUMBER() OVER (PARTITION BY BookId
                        ORDER BY CASE WHEN QueuePosition IS NULL THEN 1 ELSE 0 END,
                            QueuePosition, ReservationDate, CreatedAt, Id) AS rn
                    FROM Reservations WHERE DeletedAt IS NULL AND Status = 'Waiting'
                )
                UPDATE queue SET QueuePosition = rn;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Reservations_BookCopyId",
                table: "Reservations",
                column: "BookCopyId",
                unique: true,
                filter: "[DeletedAt] IS NULL AND [Status] = 'ReadyForPickup' AND [BookCopyId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Reservations_BookId_QueuePosition",
                table: "Reservations",
                columns: new[] { "BookId", "QueuePosition" },
                unique: true,
                filter: "[DeletedAt] IS NULL AND [Status] = 'Waiting'");

            migrationBuilder.CreateIndex(
                name: "IX_Reservations_BookId_UserId",
                table: "Reservations",
                columns: new[] { "BookId", "UserId" },
                unique: true,
                filter: "[DeletedAt] IS NULL AND [Status] IN ('Waiting', 'ReadyForPickup')");

            migrationBuilder.AddForeignKey(
                name: "FK_Reservations_BookCopies_BookCopyId",
                table: "Reservations",
                column: "BookCopyId",
                principalTable: "BookCopies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Reservations_BookCopies_BookCopyId",
                table: "Reservations");

            migrationBuilder.DropIndex(
                name: "IX_Reservations_BookCopyId",
                table: "Reservations");

            migrationBuilder.DropIndex(
                name: "IX_Reservations_BookId_QueuePosition",
                table: "Reservations");

            migrationBuilder.DropIndex(
                name: "IX_Reservations_BookId_UserId",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "BookCopyId",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "PickupExpiresAt",
                table: "Reservations");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Reservations");

            migrationBuilder.CreateIndex(
                name: "IX_Reservations_BookId",
                table: "Reservations",
                column: "BookId");
        }
    }
}
