using LibraryManagementSystem_BE.Data;
using LibraryManagementSystem_BE.Configurations;
using LibraryManagementSystem_BE.Repositories;
using LibraryManagementSystem_BE.Repositories.Roles;
using LibraryManagementSystem_BE.Services;
using LibraryManagementSystem_BE.Services.Roles;
using LibraryManagementSystem_BE.Services.Auth;
using LibraryManagementSystem_BE.Services.Auth.Interfaces;
using LibraryManagementSystem_BE.Middlewares;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.OpenApi;
using AuthRefreshTokenRepository = LibraryManagementSystem_BE.Repositories.Auth.RefreshTokenRepository;
using AuthRefreshTokenRepositoryInterface = LibraryManagementSystem_BE.Repositories.Auth.Interfaces.IRefreshTokenRepository;

DotNetEnv.Env.Load();

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddEnvironmentVariables();

// Controllers
builder.Services.AddControllers();


builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "LibraHub API",
        Version = "v1",
        Description = "Library Management System API"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter your JWT Access Token"
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference(
                "Bearer", document)] = []
        });
});



var jwtSettings = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>()
    ?? throw new InvalidOperationException("JwtSettings configuration is required.");
if (Encoding.UTF8.GetByteCount(jwtSettings.SigningKey) < 32)
    throw new InvalidOperationException("JwtSettings:SigningKey must be at least 32 bytes.");
if (jwtSettings.AccessTokenMinutes <= 0 || jwtSettings.RefreshTokenDays <= 0)
    throw new InvalidOperationException("JWT token lifetimes must be positive.");


builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection(JwtSettings.SectionName));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtSettings.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.SigningKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });
builder.Services.Configure<GoogleAuthSettings>(
    builder.Configuration.GetSection(
        GoogleAuthSettings.SectionName
    )
);
// Database
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<LibraryManagementSystem_BE.Services.Finance.FinanceService>();
builder.Services.Configure<LibraryManagementSystem_BE.Services.Finance.VnPayOptions>(options =>
{
    options.TmnCode = builder.Configuration["VNPAY_TMN_CODE"] ?? "";
    options.HashSecret = builder.Configuration["VNPAY_HASH_SECRET"] ?? "";
    options.PaymentUrl = builder.Configuration["VNPAY_PAYMENT_URL"] ?? "";
    options.ReturnUrl = builder.Configuration["VNPAY_RETURN_URL"] ?? "";
    options.IpnUrl = builder.Configuration["VNPAY_IPN_URL"] ?? "";
});
builder.Services.AddScoped<LibraryManagementSystem_BE.Services.Finance.VnPayService>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Services.Finance.PolicyService>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Repositories.AdminDashboard.IAdminDashboardRepository,
    LibraryManagementSystem_BE.Repositories.AdminDashboard.AdminDashboardRepository>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Services.AdminDashboard.IAdminDashboardService,
    LibraryManagementSystem_BE.Services.AdminDashboard.AdminDashboardService>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Repositories.StaffDashboard.IStaffDashboardRepository,
    LibraryManagementSystem_BE.Repositories.StaffDashboard.StaffDashboardRepository>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Services.StaffDashboard.IStaffDashboardService,
    LibraryManagementSystem_BE.Services.StaffDashboard.StaffDashboardService>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Repositories.AuditLogs.IAuditLogRepository,
    LibraryManagementSystem_BE.Repositories.AuditLogs.AuditLogRepository>();
builder.Services.AddScoped<LibraryManagementSystem_BE.Services.AuditLogs.IAuditLogService,
    LibraryManagementSystem_BE.Services.AuditLogs.AuditLogService>();

// Dependency Injection
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IRoleRepository, RoleRepository>();
builder.Services.AddScoped<IRoleService, RoleService>();
builder.Services.AddScoped<AuthRefreshTokenRepositoryInterface, AuthRefreshTokenRepository>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<PasswordResetService>();
builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddScoped<IPasswordHasher, PasswordHasher>();
builder.Services.AddScoped<IAuthorRepository, AuthorRepository>();
builder.Services.AddScoped<IAuthorService, AuthorService>();
builder.Services.AddScoped<IPublisherRepository, PublisherRepository>();
builder.Services.AddScoped<IPublisherService, PublisherService>();
builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<ISupplierRepository, SupplierRepository>();
builder.Services.AddScoped<ISupplierService, SupplierService>();
builder.Services.AddScoped<ILocationRepository, LocationRepository>();
builder.Services.AddScoped<ILocationService, LocationService>();
builder.Services.AddScoped<IImportReceiptRepository, ImportReceiptRepository>();
builder.Services.AddScoped<IImportReceiptService, ImportReceiptService>();
builder.Services.AddScoped<IBookRepository, BookRepository>();
builder.Services.AddScoped<IBookService, BookService>();
builder.Services.AddScoped<IBookAuthorRepository, BookAuthorRepository>();
builder.Services.AddScoped<IBookAuthorService, BookAuthorService>();
builder.Services.AddScoped<IReviewRepository, ReviewRepository>();
builder.Services.AddScoped<IReviewService, ReviewService>();
builder.Services.AddScoped<IReservationRepository, ReservationRepository>();
builder.Services.AddScoped<IReservationService, ReservationService>();
builder.Services.AddScoped<ReservationQueue>();
builder.Services.AddHostedService<ReservationExpiryWorker>();
builder.Services.AddScoped<IBookCopiesRepository, BookCopiesRepository>();
builder.Services.AddScoped<IBookCopiesService, BookCopiesService>();
builder.Services.AddScoped<IBorrowingRepository, BorrowingRepository>();
builder.Services.AddScoped<IBorrowingService, BorrowingService>();
builder.Services.AddScoped<RenewalService>();
builder.Services.AddScoped<IImportDetailRepository, ImportDetailRepository>();
builder.Services.AddScoped<IImportDetailService, ImportDetailService>();
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IFilesRepository, FilesRepository>();
builder.Services.AddSingleton<IFileStorageService, LocalFileStorageService>();
builder.Services.AddScoped<IFileService, FileService>();

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();
// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
