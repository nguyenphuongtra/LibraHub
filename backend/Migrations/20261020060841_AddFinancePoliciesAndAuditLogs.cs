using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LibraryManagementSystem_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddFinancePoliciesAndAuditLogs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // SQL imports may already contain finance tables without EF migration history.
            // Preserve rows; missing required values must be backfilled explicitly.
            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Users', N'MembershipId') IS NULL
                    ALTER TABLE [dbo].[Users] ADD [MembershipId] uniqueidentifier NULL;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Borrowings', N'MembershipId') IS NULL
                    ALTER TABLE [dbo].[Borrowings] ADD [MembershipId] uniqueidentifier NULL;
                """);

            migrationBuilder.Sql("""
                IF OBJECT_ID(N'dbo.AuditLogs', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[AuditLogs] (
                        [Id] uniqueidentifier NOT NULL,
                        [UserId] uniqueidentifier NULL,
                        [Action] varchar(50) NOT NULL,
                        [EntityName] varchar(100) NOT NULL,
                        [EntityId] uniqueidentifier NOT NULL,
                        [OldValue] nvarchar(max) NULL,
                        [NewValue] nvarchar(max) NULL,
                        [Timestamp] datetime2 NOT NULL,
                        [IPAddress] varchar(45) NULL,
                        CONSTRAINT [PK_AuditLogs] PRIMARY KEY ([Id])
                    );
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'Id') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[AuditLogs])
                        THROW 51000, 'Cannot add required column AuditLogs.Id to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [Id] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'UserId') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [UserId] uniqueidentifier NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'Action') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[AuditLogs])
                        THROW 51000, 'Cannot add required column AuditLogs.Action to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [Action] varchar(50) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'EntityName') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[AuditLogs])
                        THROW 51000, 'Cannot add required column AuditLogs.EntityName to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [EntityName] varchar(100) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'EntityId') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[AuditLogs])
                        THROW 51000, 'Cannot add required column AuditLogs.EntityId to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [EntityId] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'OldValue') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [OldValue] nvarchar(max) NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'NewValue') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [NewValue] nvarchar(max) NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'Timestamp') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[AuditLogs])
                        THROW 51000, 'Cannot add required column AuditLogs.Timestamp to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [Timestamp] datetime2 NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.AuditLogs', N'IPAddress') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] ADD [IPAddress] varchar(45) NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF OBJECT_ID(N'dbo.Fines', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[Fines] (
                        [Id] uniqueidentifier NOT NULL,
                        [BorrowingDetailId] uniqueidentifier NOT NULL,
                        [FineType] varchar(20) NOT NULL,
                        [Amount] decimal(10,2) NOT NULL,
                        [Reason] nvarchar(255) NULL,
                        [Status] varchar(20) NOT NULL,
                        [CreatedAt] datetime2 NOT NULL,
                        [UpdatedAt] datetime2 NULL,
                        [DeletedAt] datetime2 NULL,
                        CONSTRAINT [PK_Fines] PRIMARY KEY ([Id])
                    );
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'Id') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Fines])
                        THROW 51000, 'Cannot add required column Fines.Id to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [Id] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'BorrowingDetailId') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Fines])
                        THROW 51000, 'Cannot add required column Fines.BorrowingDetailId to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [BorrowingDetailId] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'FineType') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Fines])
                        THROW 51000, 'Cannot add required column Fines.FineType to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [FineType] varchar(20) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'Amount') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Fines])
                        THROW 51000, 'Cannot add required column Fines.Amount to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [Amount] decimal(10,2) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'Reason') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [Reason] nvarchar(255) NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'Status') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Fines])
                        THROW 51000, 'Cannot add required column Fines.Status to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [Status] varchar(20) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'CreatedAt') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Fines])
                        THROW 51000, 'Cannot add required column Fines.CreatedAt to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [CreatedAt] datetime2 NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'UpdatedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [UpdatedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Fines', N'DeletedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[Fines] ADD [DeletedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.Fines') AND name = N'CK_Fines_Amount')
                    EXEC(N'ALTER TABLE [dbo].[Fines] WITH CHECK ADD CONSTRAINT [CK_Fines_Amount] CHECK ([Amount] > 0)');
                """);

            migrationBuilder.Sql("""
                IF OBJECT_ID(N'dbo.Memberships', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[Memberships] (
                        [Id] uniqueidentifier NOT NULL,
                        [Name] nvarchar(100) NOT NULL,
                        [Status] bit NOT NULL,
                        [CreatedAt] datetime2 NOT NULL,
                        [UpdatedAt] datetime2 NULL,
                        [DeletedAt] datetime2 NULL,
                        CONSTRAINT [PK_Memberships] PRIMARY KEY ([Id])
                    );
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Memberships', N'Id') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Memberships])
                        THROW 51000, 'Cannot add required column Memberships.Id to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Memberships] ADD [Id] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Memberships', N'Name') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Memberships])
                        THROW 51000, 'Cannot add required column Memberships.Name to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Memberships] ADD [Name] nvarchar(100) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Memberships', N'Status') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Memberships])
                        THROW 51000, 'Cannot add required column Memberships.Status to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Memberships] ADD [Status] bit NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Memberships', N'CreatedAt') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Memberships])
                        THROW 51000, 'Cannot add required column Memberships.CreatedAt to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Memberships] ADD [CreatedAt] datetime2 NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Memberships', N'UpdatedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[Memberships] ADD [UpdatedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Memberships', N'DeletedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[Memberships] ADD [DeletedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF OBJECT_ID(N'dbo.Payments', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[Payments] (
                        [Id] uniqueidentifier NOT NULL,
                        [FineId] uniqueidentifier NOT NULL,
                        [Amount] decimal(10,2) NOT NULL,
                        [PaymentDate] datetime2 NOT NULL,
                        [PaymentMethod] varchar(30) NOT NULL,
                        [TransactionCode] varchar(100) NOT NULL,
                        [Status] varchar(20) NOT NULL,
                        [Note] nvarchar(255) NULL,
                        CONSTRAINT [PK_Payments] PRIMARY KEY ([Id])
                    );
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'Id') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.Id to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [Id] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'FineId') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.FineId to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [FineId] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'Amount') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.Amount to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [Amount] decimal(10,2) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'PaymentDate') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.PaymentDate to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [PaymentDate] datetime2 NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'PaymentMethod') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.PaymentMethod to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [PaymentMethod] varchar(30) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'TransactionCode') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.TransactionCode to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [TransactionCode] varchar(100) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'Status') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[Payments])
                        THROW 51000, 'Cannot add required column Payments.Status to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [Status] varchar(20) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.Payments', N'Note') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[Payments] ADD [Note] nvarchar(255) NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.Payments') AND name = N'CK_Payments_Amount')
                    EXEC(N'ALTER TABLE [dbo].[Payments] WITH CHECK ADD CONSTRAINT [CK_Payments_Amount] CHECK ([Amount] > 0)');
                """);

            migrationBuilder.Sql("""
                IF OBJECT_ID(N'dbo.BorrowingPolicies', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[BorrowingPolicies] (
                        [Id] uniqueidentifier NOT NULL,
                        [MembershipId] uniqueidentifier NOT NULL,
                        [MaxBooks] int NOT NULL,
                        [BorrowDays] int NOT NULL,
                        [MaxRenewals] int NOT NULL,
                        [EffectiveFrom] date NOT NULL,
                        [EffectiveTo] date NULL,
                        [Status] bit NOT NULL,
                        [CreatedAt] datetime2 NOT NULL,
                        [UpdatedAt] datetime2 NULL,
                        [DeletedAt] datetime2 NULL,
                        CONSTRAINT [PK_BorrowingPolicies] PRIMARY KEY ([Id])
                    );
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'Id') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.Id to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [Id] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'MembershipId') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.MembershipId to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [MembershipId] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'MaxBooks') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.MaxBooks to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [MaxBooks] int NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'BorrowDays') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.BorrowDays to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [BorrowDays] int NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'MaxRenewals') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.MaxRenewals to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [MaxRenewals] int NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'EffectiveFrom') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.EffectiveFrom to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [EffectiveFrom] date NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'EffectiveTo') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [EffectiveTo] date NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'Status') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.Status to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [Status] bit NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'CreatedAt') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[BorrowingPolicies])
                        THROW 51000, 'Cannot add required column BorrowingPolicies.CreatedAt to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [CreatedAt] datetime2 NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'UpdatedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [UpdatedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.BorrowingPolicies', N'DeletedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] ADD [DeletedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.BorrowingPolicies') AND name = N'CK_BorrowingPolicies_Dates')
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] WITH CHECK ADD CONSTRAINT [CK_BorrowingPolicies_Dates] CHECK ([EffectiveTo] IS NULL OR [EffectiveTo] >= [EffectiveFrom])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.BorrowingPolicies') AND name = N'CK_BorrowingPolicies_Limits')
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] WITH CHECK ADD CONSTRAINT [CK_BorrowingPolicies_Limits] CHECK ([MaxBooks] > 0 AND [BorrowDays] > 0 AND [MaxRenewals] >= 0)');
                """);

            migrationBuilder.Sql("""
                IF OBJECT_ID(N'dbo.FinePolicies', N'U') IS NULL
                BEGIN
                    CREATE TABLE [dbo].[FinePolicies] (
                        [Id] uniqueidentifier NOT NULL,
                        [FineType] varchar(20) NOT NULL,
                        [MembershipId] uniqueidentifier NOT NULL,
                        [AmountPerDay] decimal(10,2) NOT NULL,
                        [FixedAmount] decimal(10,2) NOT NULL,
                        [EffectiveFrom] date NOT NULL,
                        [EffectiveTo] date NULL,
                        [Status] bit NOT NULL,
                        [CreatedAt] datetime2 NOT NULL,
                        [UpdatedAt] datetime2 NULL,
                        [DeletedAt] datetime2 NULL,
                        CONSTRAINT [PK_FinePolicies] PRIMARY KEY ([Id])
                    );
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'Id') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.Id to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [Id] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'FineType') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.FineType to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [FineType] varchar(20) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'MembershipId') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.MembershipId to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [MembershipId] uniqueidentifier NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'AmountPerDay') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.AmountPerDay to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [AmountPerDay] decimal(10,2) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'FixedAmount') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.FixedAmount to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [FixedAmount] decimal(10,2) NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'EffectiveFrom') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.EffectiveFrom to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [EffectiveFrom] date NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'EffectiveTo') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [EffectiveTo] date NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'Status') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.Status to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [Status] bit NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'CreatedAt') IS NULL
                BEGIN
                    IF EXISTS (SELECT 1 FROM [dbo].[FinePolicies])
                        THROW 51000, 'Cannot add required column FinePolicies.CreatedAt to existing records. Backfill this column before retrying the migration.', 1;
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [CreatedAt] datetime2 NOT NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'UpdatedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [UpdatedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH(N'dbo.FinePolicies', N'DeletedAt') IS NULL
                BEGIN
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] ADD [DeletedAt] datetime2 NULL');
                END;
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.FinePolicies') AND name = N'CK_FinePolicies_Amounts')
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] WITH CHECK ADD CONSTRAINT [CK_FinePolicies_Amounts] CHECK ([AmountPerDay] >= 0 AND [FixedAmount] >= 0)');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID(N'dbo.FinePolicies') AND name = N'CK_FinePolicies_Dates')
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] WITH CHECK ADD CONSTRAINT [CK_FinePolicies_Dates] CHECK ([EffectiveTo] IS NULL OR [EffectiveTo] >= [EffectiveFrom])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Users') AND name = N'IX_Users_MembershipId')
                    EXEC(N'CREATE INDEX [IX_Users_MembershipId] ON [dbo].[Users] ([MembershipId])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Borrowings') AND name = N'IX_Borrowings_MembershipId')
                    EXEC(N'CREATE INDEX [IX_Borrowings_MembershipId] ON [dbo].[Borrowings] ([MembershipId])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.AuditLogs') AND name = N'IX_AuditLogs_EntityName_EntityId_Timestamp')
                    EXEC(N'CREATE INDEX [IX_AuditLogs_EntityName_EntityId_Timestamp] ON [dbo].[AuditLogs] ([EntityName], [EntityId], [Timestamp])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.AuditLogs') AND name = N'IX_AuditLogs_Timestamp')
                    EXEC(N'CREATE INDEX [IX_AuditLogs_Timestamp] ON [dbo].[AuditLogs] ([Timestamp])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.AuditLogs') AND name = N'IX_AuditLogs_UserId')
                    EXEC(N'CREATE INDEX [IX_AuditLogs_UserId] ON [dbo].[AuditLogs] ([UserId])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.BorrowingPolicies') AND name = N'IX_BorrowingPolicies_MembershipId_EffectiveFrom_EffectiveTo')
                    EXEC(N'CREATE INDEX [IX_BorrowingPolicies_MembershipId_EffectiveFrom_EffectiveTo] ON [dbo].[BorrowingPolicies] ([MembershipId], [EffectiveFrom], [EffectiveTo])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.FinePolicies') AND name = N'IX_FinePolicies_MembershipId_FineType_EffectiveFrom_EffectiveTo')
                    EXEC(N'CREATE INDEX [IX_FinePolicies_MembershipId_FineType_EffectiveFrom_EffectiveTo] ON [dbo].[FinePolicies] ([MembershipId], [FineType], [EffectiveFrom], [EffectiveTo])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Fines') AND name = N'IX_Fines_BorrowingDetailId_FineType')
                    EXEC(N'CREATE UNIQUE INDEX [IX_Fines_BorrowingDetailId_FineType] ON [dbo].[Fines] ([BorrowingDetailId], [FineType]) WHERE [DeletedAt] IS NULL');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Memberships') AND name = N'IX_Memberships_Name')
                    EXEC(N'CREATE UNIQUE INDEX [IX_Memberships_Name] ON [dbo].[Memberships] ([Name]) WHERE [DeletedAt] IS NULL');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Payments') AND name = N'IX_Payments_FineId')
                    EXEC(N'CREATE INDEX [IX_Payments_FineId] ON [dbo].[Payments] ([FineId])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Payments') AND name = N'IX_Payments_TransactionCode')
                    EXEC(N'CREATE UNIQUE INDEX [IX_Payments_TransactionCode] ON [dbo].[Payments] ([TransactionCode])');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.AuditLogs') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.AuditLogs'), N'UserId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Users') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Users'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[AuditLogs] WITH CHECK ADD CONSTRAINT [FK_AuditLogs_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [dbo].[Users] ([Id]) ON DELETE NO ACTION');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.Fines') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Fines'), N'BorrowingDetailId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.BorrowingDetails') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.BorrowingDetails'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[Fines] WITH CHECK ADD CONSTRAINT [FK_Fines_BorrowingDetails_BorrowingDetailId] FOREIGN KEY ([BorrowingDetailId]) REFERENCES [dbo].[BorrowingDetails] ([Id]) ON DELETE NO ACTION');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.Payments') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Payments'), N'FineId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Fines') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Fines'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[Payments] WITH CHECK ADD CONSTRAINT [FK_Payments_Fines_FineId] FOREIGN KEY ([FineId]) REFERENCES [dbo].[Fines] ([Id]) ON DELETE NO ACTION');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.BorrowingPolicies') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.BorrowingPolicies'), N'MembershipId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Memberships') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Memberships'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[BorrowingPolicies] WITH CHECK ADD CONSTRAINT [FK_BorrowingPolicies_Memberships_MembershipId] FOREIGN KEY ([MembershipId]) REFERENCES [dbo].[Memberships] ([Id]) ON DELETE NO ACTION');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.FinePolicies') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.FinePolicies'), N'MembershipId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Memberships') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Memberships'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[FinePolicies] WITH CHECK ADD CONSTRAINT [FK_FinePolicies_Memberships_MembershipId] FOREIGN KEY ([MembershipId]) REFERENCES [dbo].[Memberships] ([Id]) ON DELETE NO ACTION');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.Borrowings') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Borrowings'), N'MembershipId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Memberships') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Memberships'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[Borrowings] WITH CHECK ADD CONSTRAINT [FK_Borrowings_Memberships_MembershipId] FOREIGN KEY ([MembershipId]) REFERENCES [dbo].[Memberships] ([Id]) ON DELETE NO ACTION');
                """);

            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM sys.foreign_key_columns WHERE parent_object_id = OBJECT_ID(N'dbo.Users') AND parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Users'), N'MembershipId', 'ColumnId') AND referenced_object_id = OBJECT_ID(N'dbo.Memberships') AND referenced_column_id = COLUMNPROPERTY(OBJECT_ID(N'dbo.Memberships'), N'Id', 'ColumnId'))
                    EXEC(N'ALTER TABLE [dbo].[Users] WITH CHECK ADD CONSTRAINT [FK_Users_Memberships_MembershipId] FOREIGN KEY ([MembershipId]) REFERENCES [dbo].[Memberships] ([Id]) ON DELETE NO ACTION');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Borrowings_Memberships_MembershipId",
                table: "Borrowings");

            migrationBuilder.DropForeignKey(
                name: "FK_Users_Memberships_MembershipId",
                table: "Users");

            migrationBuilder.DropTable(
                name: "AuditLogs");

            migrationBuilder.DropTable(
                name: "BorrowingPolicies");

            migrationBuilder.DropTable(
                name: "FinePolicies");

            migrationBuilder.DropTable(
                name: "Payments");

            migrationBuilder.DropTable(
                name: "Memberships");

            migrationBuilder.DropTable(
                name: "Fines");

            migrationBuilder.DropIndex(
                name: "IX_Users_MembershipId",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Borrowings_MembershipId",
                table: "Borrowings");

            migrationBuilder.DropColumn(
                name: "MembershipId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "MembershipId",
                table: "Borrowings");
        }
    }
}
