# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore dependencies first for better Docker layer caching
COPY LibraryManagementSystem_BE.csproj ./
RUN dotnet restore LibraryManagementSystem_BE.csproj

# Copy source code and publish
COPY . ./
RUN dotnet publish LibraryManagementSystem_BE.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

# Stage 2: Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# Create upload directory and ensure permissions for non-root app user
RUN mkdir -p /app/App_Data/uploads && chown -R app:app /app

COPY --from=build --chown=app:app /app/publish ./

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 8080
USER app

ENTRYPOINT ["dotnet", "LibraryManagementSystem_BE.dll"]
