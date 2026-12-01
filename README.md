# LibraHub — Library Management System

LibraHub is a web application for managing library operations. It includes a React frontend and an ASP.NET Core REST API. Features cover book catalog search, accounts and roles, borrowing, returns and renewals, reservations, copy and acquisition management, notifications, reviews, fines, and VNPay payments.

## Tech stack

- **Frontend:** React 19, Vite 8, React Router, TanStack Query, Axios.
- **Backend:** ASP.NET Core 10, Entity Framework Core 10, JWT, Swagger.
- **Database:** Microsoft SQL Server.
- **Optional integrations:** Google Sign-In, SMTP for password recovery, VNPay Sandbox.

## Project structure

```text
.
├── backend/       # ASP.NET Core API, migrations, and sample configuration
└── frontend/      # React/Vite client
```

## Prerequisites

- .NET SDK 10.
- Node.js compatible with Vite 8 and npm.
- A running SQL Server instance, such as SQL Server Developer/Express or SQL Server in a container.
- EF Core CLI: `dotnet tool install --global dotnet-ef` (if it is not already installed).

## Run locally

### 1. Configure the backend

Create `backend/.env` from the sample file:

```bash
cp backend/.env.example backend/.env
```

Set the required values in `backend/.env`:

```dotenv
ConnectionStrings__DefaultConnection=Server=localhost;Database=LibraHub;Trusted_Connection=True;TrustServerCertificate=True
JwtSettings__SigningKey=<random secret at least 32 bytes long>
JwtSettings__Issuer=LibraryManagementSystem
JwtSettings__Audience=LibraryManagementSystem.Client
Frontend__BaseUrl=http://localhost:5173
```

Adjust the connection string for your SQL Server address and authentication method. For SQL Server authentication, use a connection string like:

```text
Server=localhost,1433;Database=LibraHub;User Id=<username>;Password=<password>;TrustServerCertificate=True
```

`JwtSettings__SigningKey` is required; the API rejects signing keys shorter than 32 bytes. Use a randomly generated value for your environment and do not commit real secrets to Git.

### 2. Create or update the database

From the repository root, run:

```bash
dotnet ef database update --project backend/LibraryManagementSystem_BE.csproj
```

This applies the existing migrations in `backend/Migrations` to the database specified by the connection string.

### 3. Start the API

```bash
dotnet run --project backend/LibraryManagementSystem_BE.csproj --launch-profile http
```

The API listens at `http://localhost:5193`. When running in the Development environment, Swagger UI is available at `http://localhost:5193/swagger`.

### 4. Configure and start the frontend

In a separate terminal, create the frontend environment file:

```bash
cp frontend/.env.example frontend/.env
```

With the default setup, leave `VITE_API_BASE_URL` empty and keep `API_PROXY_TARGET=http://localhost:5193`. Vite forwards `/api` requests to the backend.

Install dependencies and start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Optional integrations

- **Google Sign-In:** Set the same Google OAuth Client ID in `GoogleAuth__ClientId` in `backend/.env` and `VITE_GOOGLE_CLIENT_ID` in `frontend/.env`.
- **Password recovery by email:** Configure `Email__SmtpHost`, `Email__SmtpPort`, `Email__From`, `Email__Username`, and `Email__Password`. Set `Frontend__BaseUrl` to the frontend URL.
- **VNPay:** Set `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAYMENT_URL`, `VNPAY_RETURN_URL`, and `VNPAY_IPN_URL`. The callback URLs must be reachable by VNPay.

Features that depend on an integration will not work until that service is configured. Do not commit `.env` files or real credentials.

## Common commands

Run commands from the repository root unless noted otherwise:

```bash
# Frontend: lint
cd frontend && npm run lint

# Frontend: production build
npm run build

# Frontend: API contract checks
npm run test:api

# Backend: build
cd .. && dotnet build backend/LibraryManagementSystem_BE.csproj
```

## API documentation

In the Development environment, open Swagger at `http://localhost:5193/swagger` to browse and try the API endpoints. Endpoint controllers are located in `backend/Controllers`.

## Data notes

Public registration creates accounts with the `Member` role. The system roles are `Admin`, `Librarian`, and `Member`. Create or assign administrator access through the appropriate management flow for your environment. The `backend/seed_*.sql` scripts are for specific data scenarios; review their contents and database impact before running them.
