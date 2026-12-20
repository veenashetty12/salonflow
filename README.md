# SalonFlow — Salon Appointment Booking & Management System

**Modern Luxury · Minimal · Responsive · Database-Protected Concurrency**

SalonFlow is a full-stack salon appointment booking and management platform built with **Next.js (TypeScript)**, **Java 21 / Spring Boot 3**, and **PostgreSQL 16**.

---

## Key Features

### Customer Experience
- **Luxury Brand Website:** Responsive homepage, curated gallery, about, and contact pages.
- **Filterable Service Menu:** Category filtering with pricing, durations, and direct booking links.
- **5-Step Guided Booking Flow:** Select service → specialist ("Any Available" or specific stylist) & date → real-time available slots → guest details → review & submit.
- **Self-Service Booking Status & Cancellation:** Customers can view their booking status by reference code (`SF-XXXXXX`) and cancel or reschedule online without exposing PII.

### Admin Dashboard
- **Protected Admin Portal (`/admin`):** Authenticated via `HttpOnly` JWT cookies and Next.js route middleware.
- **Overview Metrics:** Total, pending, confirmed, completed, and cancelled counts plus upcoming & recent activity.
- **Appointment Management:** Search, filter by status/date, inspect details, and transition statuses (`Accept`, `Reject`, `Complete`, `Cancel`).
- **Service, Customer & Settings Management:** Full CRUD for services, customer appointment history, configurable operating hours, and holiday closures.

### Engineering Highlights
- **Database-Level Double-Booking Protection:** Uses a PostgreSQL `btree_gist` `EXCLUDE USING gist` constraint scoped by `(staff_id, appointment_date, tsrange(...))` so concurrent requests for the same specialist and overlapping time cannot both succeed.
- **Idempotent Booking Submissions:** Unique `idempotency_key` constraint ensures accidental double-clicks or network retries never create duplicate appointments.
- **Flyway Migrations:** Versioned SQL migrations (`V1`–`V5`) as the single source of truth (`hibernate.ddl-auto: validate`).

---

## Architecture

```text
SalonFlow/
├── backend/                  # Java 21 + Spring Boot 3.3 + Spring Security + Flyway
│   ├── Dockerfile
│   └── src/main/resources/db/
│       ├── migration/        # Core schema, seed data, and staff table
│       └── pg_only/          # PostgreSQL btree_gist exclusion constraints
├── frontend/                 # Next.js 14 (App Router) + TypeScript + Tailwind CSS
│   ├── Dockerfile
│   └── src/middleware.ts     # Edge guard for /admin routes
├── .github/workflows/ci.yml  # CI for Maven tests + Next.js typecheck & build
└── docker-compose.yml        # Local PostgreSQL 16
```

---

## Quick Start (Local Development)

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Run the Spring Boot Backend
```bash
mvn -f backend/pom.xml spring-boot:run
```
- API runs on `http://localhost:8080`
- Default local admin credentials: `admin@salonflow.com` / `Admin123!`

### 3. Run the Next.js Frontend
```bash
npm --prefix frontend install
npm --prefix frontend run dev
```
*(On Windows PowerShell, use `npm.cmd` if script execution policy restricts `npm.ps1`.)*
- Customer Website: `http://localhost:3000`
- Admin Dashboard: `http://localhost:3000/admin/login`

---

## Verification

```bash
# Backend unit & integration tests
mvn -f backend/pom.xml test

# Frontend typecheck & production build
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

---

## Deploying to Production (Neon + Render/Railway + Vercel)

1. **PostgreSQL (Neon):** Create a free PostgreSQL 16 database and copy the JDBC connection string, username, and password.
2. **Backend (Render / Railway):** Deploy `backend/Dockerfile` with:
   - `SPRING_DATASOURCE_URL`
   - `SPRING_DATASOURCE_USERNAME`
   - `SPRING_DATASOURCE_PASSWORD`
   - `JWT_SECRET` (32+ random characters)
   - `ADMIN_DEFAULT_PASSWORD` (demo admin password)
   - `JWT_COOKIE_SECURE=true`
3. **Frontend (Vercel):** Set Root Directory to `frontend` and add:
   - `BACKEND_URL=https://your-backend-url.onrender.com`
   *(Next.js rewrites `/api/*` to `BACKEND_URL`, keeping `HttpOnly` auth cookies same-origin so `middleware.ts` works seamlessly.)*
