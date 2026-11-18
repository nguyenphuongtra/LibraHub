using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using LibraryManagementSystem_BE.DTOs.Common;
using LibraryManagementSystem_BE.Exceptions;

namespace LibraryManagementSystem_BE.Middlewares
{
    public class ExceptionHandlingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionHandlingMiddleware> _logger;
        private readonly IHostEnvironment _env;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public ExceptionHandlingMiddleware(
            RequestDelegate next,
            ILogger<ExceptionHandlingMiddleware> logger,
            IHostEnvironment env)
        {
            _next = next;
            _logger = logger;
            _env = env;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (Exception ex)
            {
                await HandleExceptionAsync(context, ex);
            }
        }

        private async Task HandleExceptionAsync(HttpContext context, Exception exception)
        {
            var (statusCode, message) = MapException(exception);

            if (statusCode >= StatusCodes.Status500InternalServerError)
            {
                _logger.LogError(
                    exception,
                    "Unhandled exception. TraceId={TraceId} {Method} {Path}",
                    context.TraceIdentifier,
                    context.Request.Method,
                    context.Request.Path);
            }
            else
            {
                _logger.LogWarning(
                    exception,
                    "Handled exception {StatusCode}. TraceId={TraceId} {Method} {Path}",
                    statusCode,
                    context.TraceIdentifier,
                    context.Request.Method,
                    context.Request.Path);
            }

            var response = new ErrorResponse
            {
                StatusCode = statusCode,
                Message = message,
                Detail = _env.IsDevelopment() ? exception.ToString() : null,
                TraceId = context.TraceIdentifier,
                Timestamp = DateTime.UtcNow
            };

            context.Response.ContentType = "application/json";
            context.Response.StatusCode = statusCode;

            await context.Response.WriteAsync(JsonSerializer.Serialize(response, JsonOptions));
        }

        private static (int StatusCode, string Message) MapException(Exception exception)
        {
            return exception switch
            {
                DbUpdateConcurrencyException =>
                    (StatusCodes.Status409Conflict, "Data changed concurrently. Please retry."),
                DbUpdateException { InnerException: SqlException { Number: 2601 or 2627 } } =>
                    (StatusCodes.Status409Conflict, "A conflicting record already exists. Please refresh and retry."),
                SqlException { Number: 51000 or 1205 } =>
                    (StatusCodes.Status409Conflict, "Inventory is busy. Please retry."),
                AppException appEx => (appEx.StatusCode, appEx.Message),
                ArgumentException or InvalidOperationException =>
                    (StatusCodes.Status400BadRequest, exception.Message),
                KeyNotFoundException =>
                    (StatusCodes.Status404NotFound, exception.Message),
                UnauthorizedAccessException =>
                    (StatusCodes.Status401Unauthorized, exception.Message),
                _ => (
                    StatusCodes.Status500InternalServerError,
                    "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.")
            };
        }
    }
}
