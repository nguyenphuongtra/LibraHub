namespace LibraryManagementSystem_BE.Services.Auth.Interfaces
{
    public interface IPasswordHasher
    {
        void CreateHash(string password, out byte[] hash, out byte[] salt);
        bool Verify(string password, byte[] storedHash, byte[] storedSalt);
    }
}