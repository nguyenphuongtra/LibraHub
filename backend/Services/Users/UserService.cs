
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.DTOs.Users;
using LibraryManagementSystem_BE.Exceptions;
using LibraryManagementSystem_BE.Models;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Repositories.Roles;
using LibraryManagementSystem_BE.Services.Auth.Interfaces;

namespace LibraryManagementSystem_BE.Services
{
    public class UserService : IUserService
    {
        private readonly IUserRepository _userRepository;
        private readonly IPasswordHasher _passwordHasher;
        private readonly IRoleRepository _roleRepository;

        public UserService(
            IUserRepository userRepository,
            IPasswordHasher passwordHasher,
            IRoleRepository roleRepository)
        {
            _userRepository = userRepository;
            _passwordHasher = passwordHasher;
            _roleRepository = roleRepository;
        }

        public async Task<PagedResult<UserResponseDto>> GetAllAsync(
            UserQueryParameters queryParams)
        {
            var pagedUsers = await _userRepository.GetAllAsync(queryParams);

            var mappedItems = pagedUsers.Items
                .Select(MapToResponseDto)
                .ToList();

            return new PagedResult<UserResponseDto>(
                mappedItems,
                pagedUsers.TotalCount,
                pagedUsers.PageNumber,
                pagedUsers.PageSize
            );
        }

        public async Task<UserResponseDto?> GetByIdAsync(Guid id)
        {
            var user = await _userRepository.GetByIdAsync(id);

            if (user == null)
                throw new NotFoundException("User not found.");

            return MapToResponseDto(user);
        }

        public async Task<UserResponseDto> CreateAsync(AdminUserCreateDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.FullName))
                throw new BadRequestException("Full name is required.");
            if (dto.RoleId == Guid.Empty)
                throw new BadRequestException("A valid role is required.");
            if (!Enum.IsDefined(dto.Gender))
                throw new BadRequestException("Gender is invalid.");

            var email = dto.Email.Trim();
            if (await _userRepository.GetByEmailAsync(email) != null)
                throw new ConflictException("Email already exists.");

            var role = await _roleRepository.GetByIdAsync(dto.RoleId);
            if (role == null)
                throw new NotFoundException("Role not found.");

            _passwordHasher.CreateHash(dto.Password, out var passwordHash, out var passwordSalt);
            var user = new User
            {
                Id = Guid.NewGuid(),
                RoleId = role.Id,
                Role = role,
                UserCode = $"USR-{Guid.NewGuid():N}"[..16].ToUpperInvariant(),
                Email = email,
                PasswordHash = passwordHash,
                PasswordSalt = passwordSalt,
                FullName = dto.FullName.Trim(),
                PhoneNumber = dto.PhoneNumber,
                DateOfBirth = dto.DateOfBirth,
                Gender = dto.Gender,
                Address = dto.Address,
                Status = UserStatus.Active,
                CreatedAt = DateTime.UtcNow
            };

            await _userRepository.AddAsync(user);
            await _userRepository.SaveChangesAsync();
            return MapToResponseDto(user);
        }

        public async Task<UserResponseDto> UpdateAsync(
            Guid id,
            UserUpdateDto dto)
        {
            var user = await _userRepository.GetByIdAsync(id);

            if (user == null)
                throw new NotFoundException("User not found.");

            if (string.IsNullOrWhiteSpace(dto.Email))
                throw new BadRequestException("Email is required.");

            if (string.IsNullOrWhiteSpace(dto.FullName))
                throw new BadRequestException("Full name is required.");

            var email = dto.Email.Trim();

            var emailExists = await _userRepository.GetByEmailAsync(email);

            if (emailExists != null && emailExists.Id != id)
                throw new ConflictException("Email already exists.");

            user.Email = email;
            user.FullName = dto.FullName.Trim();
            user.PhoneNumber = dto.PhoneNumber;
            user.DateOfBirth = dto.DateOfBirth;
            user.Gender = dto.Gender;
            user.AvatarUrl = dto.AvatarUrl;
            user.Address = dto.Address;
            user.UpdatedAt = DateTime.UtcNow;

            await _userRepository.UpdateAsync(user);
            await _userRepository.SaveChangesAsync();

            return MapToResponseDto(user);
        }

        public async Task<UserResponseDto> ChangePasswordAsync(
            Guid id,
            UserChangePasswordDto dto)
        {
            var user = await _userRepository.GetByIdAsync(id);

            if (user == null)
                throw new NotFoundException("User not found.");

            if (string.IsNullOrWhiteSpace(dto.CurrentPassword))
                throw new BadRequestException(
                    "Current password is required."
                );

            if (!_passwordHasher.Verify(
                dto.CurrentPassword,
                user.PasswordHash,
                user.PasswordSalt))
            {
                throw new BadRequestException(
                    "Current password is incorrect."
                );
            }

            if (string.IsNullOrWhiteSpace(dto.NewPassword)
                || dto.NewPassword.Length < 8)
            {
                throw new BadRequestException(
                    "New password must be at least 8 characters."
                );
            }

            _passwordHasher.CreateHash(
                dto.NewPassword,
                out byte[] hash,
                out byte[] salt
            );

            user.PasswordHash = hash;
            user.PasswordSalt = salt;
            user.UpdatedAt = DateTime.UtcNow;

            await _userRepository.UpdateAsync(user);
            await _userRepository.SaveChangesAsync();

            return MapToResponseDto(user);
        }

        public async Task DeleteAsync(Guid id)
        {
            var user = await _userRepository.GetByIdAsync(id);

            if (user == null)
                throw new NotFoundException("User not found.");

            await _userRepository.DeleteAsync(user);
            await _userRepository.SaveChangesAsync();
        }

        private static UserResponseDto MapToResponseDto(User user)
        {
            return new UserResponseDto
            {
                Id = user.Id,
                RoleId = user.RoleId,
                MembershipId = user.MembershipId,
                UserCode = user.UserCode,
                Email = user.Email,
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber,
                DateOfBirth = user.DateOfBirth,
                Gender = user.Gender,
                AvatarUrl = user.AvatarUrl,
                Address = user.Address,
                Status = user.Status,
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt,
                RoleName = user.Role?.Name
            };
        }
    }
}
