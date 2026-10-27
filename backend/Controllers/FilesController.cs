using LibraryManagementSystem_BE.DTOs.Files;
using LibraryManagementSystem_BE.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LibraryManagementSystem_BE.Controllers;

[Route("api/files")]
[ApiController]
[Authorize]
public class FilesController : ControllerBase
{
    private readonly IFileService _fileService;

    public FilesController(IFileService fileService)
    {
        _fileService = fileService;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Librarian")]
    [RequestSizeLimit(10 * 1024 * 1024 + 64 * 1024)]
    [Consumes("multipart/form-data")]   
    public async Task<IActionResult> Upload([FromForm] FileUploadDto dto, CancellationToken cancellationToken)
    {
        try
        {
            var uploaded = await _fileService.UploadAsync(dto, cancellationToken);
            return Created(uploaded.DownloadUrl, uploaded);
        }
        catch (InvalidDataException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Download(Guid id, CancellationToken cancellationToken)
    {
        try
        {
            var file = await _fileService.DownloadAsync(id, cancellationToken);
            return File(file.Content, file.ContentType, file.FileName);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (FileNotFoundException)
        {
            return NotFound(new { message = "The stored file could not be found." });
        }
    }
}