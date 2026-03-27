# 3Drobe Backend

Backend API for the 3Drobe custom suit ordering application.

## Prerequisites

- **Docker** and **Docker Compose** (for containerized setup)
- **Node.js 20+** and **npm** (for local development only)

## Quick Start

### Option 1: Using Docker (Recommended - No Node.js Required)

1. **Rename environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Start the application:**
   ```bash
   npm run docker:start
   ```
   
   Or if you don't have npm installed:
   ```bash
   docker-compose up --build
   ```

3. **Access the API:**
   - API: http://localhost:3000
   - Swagger Documentation: http://localhost:3000/swagger

4. **Stop the application:**
   ```bash
   docker-compose down
   ```

### Option 2: Running Locally

1. **Rename environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Install dependencies and start:**
   ```bash
   npm i
   npm run start
   ```

3. **Access the API:**
   - API: http://localhost:3000
   - Swagger Documentation: http://localhost:3000/swagger

## AWS S3 Configuration

For scan image uploads, configure the following in `.env`:

```
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```

The S3 bucket needs CORS configured for presigned URL uploads:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag"]
  }
]
```

## API Documentation

Once the application is running, visit **http://localhost:3000/swagger** to view the complete API documentation with interactive endpoints.