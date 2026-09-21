-- SQL Server Script: Bang tac gia (authors) va bang lien ket sach - tac gia (book_authors)
USE LibraryDb;
GO

IF OBJECT_ID(N'dbo.authors', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.authors
    (
        id          BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_authors PRIMARY KEY,
        name        NVARCHAR(150) NOT NULL,
        bio         NVARCHAR(MAX) NULL,
        nationality NVARCHAR(60) NULL,
        deleted_at  DATETIME2 NULL
    );

    CREATE INDEX IX_authors_name ON dbo.authors(name);

    -- Insert du lieu mau
    INSERT INTO dbo.authors (name, bio, nationality)
    VALUES 
        (N'Nguyễn Nhật Ánh', N'Nhà văn Việt Nam nổi tiếng với các tác phẩm thiếu nhi', N'Việt Nam'),
        (N'Tô Hoài', N'Tác giả Dế Mèn phiêu lưu ký', N'Việt Nam'),
        (N'Haruki Murakami', N'Nhà văn đương đại Nhật Bản', N'Nhật Bản');
END
GO

IF OBJECT_ID(N'dbo.book_authors', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.book_authors
    (
        book_id     BIGINT NOT NULL,
        author_id   BIGINT NOT NULL,

        CONSTRAINT PK_book_authors PRIMARY KEY (book_id, author_id),
        CONSTRAINT FK_book_authors_authors FOREIGN KEY (author_id) REFERENCES dbo.authors(id)
    );
END
GO
