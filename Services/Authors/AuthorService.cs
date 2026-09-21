using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using LibraryManagementSystem_BE.DTOs.Authors;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;

namespace LibraryManagementSystem_BE.Services
{
    public class AuthorService : IAuthorService
    {
        private readonly IAuthorRepository _authorRepository;

        public AuthorService(IAuthorRepository authorRepository)
        {
            _authorRepository = authorRepository;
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

        public async Task<AuthorResponseDto?> GetByIdAsync(long id)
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
                throw new ArgumentException("Tên tác giả không được để trống.");

            var existing = await _authorRepository.GetByNameAsync(dto.Name.Trim());
            if (existing != null)
                throw new InvalidOperationException($"Tác giả '{dto.Name}' đã tồn tại.");

            var author = new Author
            {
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

        public async Task<AuthorResponseDto> UpdateAsync(long id, AuthorUpdateDto dto)
        {
            var author = await _authorRepository.GetByIdAsync(id);
            if (author == null)
                throw new KeyNotFoundException($"Không tìm thấy tác giả với ID = {id}.");

            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new ArgumentException("Tên tác giả không được để trống.");

            var duplicate = await _authorRepository.GetByNameAsync(dto.Name.Trim());
            if (duplicate != null && duplicate.Id != id)
                throw new InvalidOperationException($"Tác giả '{dto.Name}' đã tồn tại.");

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

        public async Task DeleteAsync(long id)
        {
            var author = await _authorRepository.GetByIdAsync(id);
            if (author == null)
                throw new KeyNotFoundException($"Không tìm thấy tác giả với ID = {id}.");

            // Xóa mềm: đánh dấu thời điểm xóa
            author.DeletedAt = DateTime.UtcNow;

            await _authorRepository.UpdateAsync(author);
            await _authorRepository.SaveChangesAsync();
        }
    }
}
