using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Authors;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Data;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem_BE.Services
{
    public class AuthorService : IAuthorService
    {
        private readonly IAuthorRepository _authorRepository;
        private readonly ApplicationDbContext _context;

        public AuthorService(IAuthorRepository authorRepository, ApplicationDbContext context)
        {
            _authorRepository = authorRepository;
            _context = context;
        }

        public async Task<IEnumerable<AuthorResponseDto>> GetAllAsync(string? keyword = null, string? nationality = null)
        {
            var authors = await _authorRepository.GetAllAsync(keyword, nationality);
            return authors.Select(a => new AuthorResponseDto
            {
                Id = a.Id,
                Name = a.Name,
                Bio = a.Bio,
                Nationality = a.Nationality
            });
        }

        public async Task<AuthorResponseDto?> GetByIdAsync(Guid id)
        {
            var author = await _authorRepository.GetByIdAsync(id);
            if (author == null) return null;

            return new AuthorResponseDto
            {
                Id = author.Id,
                Name = author.Name,
                Bio = author.Bio,
                Nationality = author.Nationality
            };
        }

        public async Task<AuthorResponseDto> CreateAsync(AuthorCreateDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Author name is required.");

            var existing = await _authorRepository.GetByNameAsync(dto.Name.Trim());
            if (existing != null)
                throw new InvalidOperationException($"Author '{dto.Name}' already exists.");

            var author = new Author
            {
                Id = Guid.NewGuid(),
                Name = dto.Name.Trim(),
                Bio = dto.Bio?.Trim(),
                Nationality = dto.Nationality?.Trim()
            };

            await _authorRepository.AddAsync(author);
            await _authorRepository.SaveChangesAsync();

            return new AuthorResponseDto
            {
                Id = author.Id,
                Name = author.Name,
                Bio = author.Bio,
                Nationality = author.Nationality
            };
        }

        public async Task<AuthorResponseDto> UpdateAsync(Guid id, AuthorUpdateDto dto)
        {
            var author = await _authorRepository.GetByIdAsync(id);
            if (author == null)
                throw new KeyNotFoundException($"Author with ID {id} not found.");

            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Author name is required.");

            var duplicate = await _authorRepository.GetByNameAsync(dto.Name.Trim());
            if (duplicate != null && duplicate.Id != id)
                throw new InvalidOperationException($"Author '{dto.Name}' already exists.");

            author.Name = dto.Name.Trim();
            author.Bio = dto.Bio?.Trim();
            author.Nationality = dto.Nationality?.Trim();

            await _authorRepository.UpdateAsync(author);
            await _authorRepository.SaveChangesAsync();

            return new AuthorResponseDto
            {
                Id = author.Id,
                Name = author.Name,
                Bio = author.Bio,
                Nationality = author.Nationality
            };
        }

        public async Task DeleteAsync(Guid id)
        {
            var author = await _authorRepository.GetByIdAsync(id);
            if (author == null)
                throw new KeyNotFoundException($"Author with ID {id} not found.");

            if (await _context.BookAuthors.AnyAsync(link => link.AuthorId == id && link.Book != null && link.Book.DeletedAt == null))
                throw new InvalidOperationException("Cannot deactivate an author linked to an active book. Remove the author from those books first.");

            author.DeletedAt = DateTime.UtcNow;

            await _authorRepository.UpdateAsync(author);
            await _authorRepository.SaveChangesAsync();
        }
    }
}
