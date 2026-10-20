using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddBorrowingDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                -- Some databases already contain the borrowing table from a SQL import.
                -- Reconcile it in this migration without deleting existing borrowing records.
                IF COL_LENGTH(N'dbo.BookCopies', N'RowVersion') IS NULL
                    ALTER TABLE [dbo].[BookCopies] ADD [RowVersion] rowversion NOT NULL;
                
                IF OBJECT_ID(N'dbo.BorrowingDetails', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[BorrowingDetails] (
                        [Id] uniqueidentifier NOT NULL CONSTRAINT [PK_BorrowingDetails] PRIMARY KEY,
                        [BorrowingId] uniqueidentifier NOT NULL,
                        [BookCopyId] uniqueidentifier NOT NULL,
                        [DueDate] date NOT NULL,
                        [ReturnDate] datetime2 NULL,
                        [ReturnedBy] uniqueidentifier NULL,
                        [ConditionOnBorrow] nvarchar(20) NULL,
                        [ConditionOnReturn] nvarchar(20) NULL,
                        [ReturnNote] nvarchar(500) NULL
                    );
                END;
                
                IF COL_LENGTH(N'dbo.BorrowingDetails', N'ReturnedBy') IS NULL
                    ALTER TABLE [dbo].[BorrowingDetails] ADD [ReturnedBy] uniqueidentifier NULL;
                
                IF COL_LENGTH(N'dbo.BorrowingDetails', N'ConditionOnBorrow') IS NULL
                    ALTER TABLE [dbo].[BorrowingDetails] ADD [ConditionOnBorrow] nvarchar(20) NULL;
                
                IF COL_LENGTH(N'dbo.BorrowingDetails', N'ConditionOnReturn') IS NULL
                    ALTER TABLE [dbo].[BorrowingDetails] ADD [ConditionOnReturn] nvarchar(20) NULL;
                
                IF COL_LENGTH(N'dbo.BorrowingDetails', N'ReturnNote') IS NULL
                    ALTER TABLE [dbo].[BorrowingDetails] ADD [ReturnNote] nvarchar(500) NULL;
                
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.BorrowingDetails'), N'BookCopyId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.BookCopies'))
                    ALTER TABLE [dbo].[BorrowingDetails] ADD CONSTRAINT [FK_BorrowingDetails_BookCopies_BookCopyId] FOREIGN KEY ([BookCopyId]) REFERENCES [dbo].[BookCopies] ([Id]) ON DELETE NO ACTION;
                
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.BorrowingDetails'), N'BorrowingId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Borrowings'))
                    ALTER TABLE [dbo].[BorrowingDetails] ADD CONSTRAINT [FK_BorrowingDetails_Borrowings_BorrowingId] FOREIGN KEY ([BorrowingId]) REFERENCES [dbo].[Borrowings] ([Id]) ON DELETE NO ACTION;
                
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.BorrowingDetails'), N'ReturnedBy', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Users'))
                    ALTER TABLE [dbo].[BorrowingDetails] ADD CONSTRAINT [FK_BorrowingDetails_Users_ReturnedBy] FOREIGN KEY ([ReturnedBy]) REFERENCES [dbo].[Users] ([Id]) ON DELETE NO ACTION;
                
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND name = N'IX_BorrowingDetails_BookCopyId')
                    EXEC(N'CREATE UNIQUE INDEX [IX_BorrowingDetails_BookCopyId] ON [dbo].[BorrowingDetails] ([BookCopyId]) WHERE [ReturnDate] IS NULL');
                
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND name = N'IX_BorrowingDetails_BorrowingId_BookCopyId')
                    EXEC(N'CREATE UNIQUE INDEX [IX_BorrowingDetails_BorrowingId_BookCopyId] ON [dbo].[BorrowingDetails] ([BorrowingId], [BookCopyId])');
                
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND name = N'IX_BorrowingDetails_ReturnedBy')
                    EXEC(N'CREATE INDEX [IX_BorrowingDetails_ReturnedBy] ON [dbo].[BorrowingDetails] ([ReturnedBy])');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BorrowingDetails");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "BookCopies");
        }
    }
}
