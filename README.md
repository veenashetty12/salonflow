# SalonFlow

**Salon Appointment Booking & Management System**<br>
Modern Luxury · Minimal · Responsive

## Architecture

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend:** Java 21, Spring Boot 3.3, Spring Security (HttpOnly JWT Cookie), Spring Data JPA, Flyway
- **Database:** PostgreSQL 16 (with `btree_gist` exclusion constraint for concurrent booking conflict protection)

## Quick Start

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Run the Spring Boot Backend
Set a private JWT signing key and initial admin password in your terminal before starting the backend. Keep the JWT key consistent between restarts and never commit either value.

PowerShell:
```powershell
$env:JWT_SECRET = -join (1..4 | ForEach-Object { [guid]::NewGuid().ToString('N') })
$env:ADMIN_DEFAULT_PASSWORD = Read-Host "Choose an initial admin password"
```

macOS/Linux:
```bash
export JWT_SECRET="$(openssl rand -hex 32)"
read -r -s -p "Choose an initial admin password: " ADMIN_DEFAULT_PASSWORD; echo
export ADMIN_DEFAULT_PASSWORD
```

Then run:
```bash
cd backend
mvn spring-boot:run
```
- API runs on `http://localhost:8080`
- Flyway automatically runs migrations (`V1__init_schema.sql`, `V2__seed_data.sql`, `V3__booking_exclusion_constraint.sql`)
- Initial admin email defaults to `admin@salonflow.com`; its password is the value you set above.

### 3. Run the Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
- Customer website: `http://localhost:3000`
- Admin dashboard: `http://localhost:3000/admin/login`

## Running Tests

### Backend Unit & Integration Tests
```bash
cd backend
mvn test
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run typecheck
npm run build
```
