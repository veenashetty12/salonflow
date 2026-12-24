
# SalonFlow — Salon Appointment Booking & Management System

**Modern Luxury · Minimal · Responsive · Database-Protected Concurrency**

**Live App:** https://salonflow-steel.vercel.app/

SalonFlow is a full-stack salon appointment booking and management platform built with **Next.js (TypeScript)**, **Java 21 / Spring Boot 3**, and **PostgreSQL 16**.

---

## Key Features

### Customer Experience
- **Luxury Brand Website:** Responsive editorial homepage (with interactive 3D hero emblem, scroll storytelling, and `VisitJourney`), curated beauty archive, `Journal` (`/journal`), about, and contact pages.
- **Filterable Service Menu & Ritual Finder:** Category filtering with pricing, durations, time-based ritual matching, and direct booking links.
- **5-Step Guided Booking Flow:** Select service → specialist ("Any Available" or specific stylist) & date → real-time available slots → guest details → review & submit.
- **Self-Service Booking Status & Cancellation:** Customers can view their booking status by reference code (`SF-XXXXXX`) without exposing PII, and cancel or reschedule appointments at least 2 hours before the slot by verifying their email or phone number.

### Admin Dashboard
- **Protected Admin Portal (`/admin`):** Authenticated via `HttpOnly` JWT cookies and Next.js route middleware.
- **Overview Metrics & Analytics:** Total, pending, confirmed, completed, and cancelled counts plus upcoming & recent activity and analytics charts.
- **Appointment Management:** Search, filter by status/date with database-level pagination, inspect details, and transition statuses (`Accept`, `Reject`, `Complete`, `Cancel`).
- **Service, Staff, Customer & Settings Management:** Full CRUD for services and specialists, customer appointment history, configurable operating hours, and holiday closures.
- **Appointment Calendar:** Switch between a paginated list and a week calendar view.
- **Multi-Currency Pricing:** Choose USD, INR (₹), EUR or GBP in settings; prices format to match.
- **Specialist–Service Mapping:** Assign which stylists perform which services; customers only see qualified specialists.
- **Email Notifications:** Optional SMTP emails for booking received, confirmed, rejected, cancelled and rescheduled (set `MAIL_ENABLED=true` and the `MAIL_*` variables; sent asynchronously so a mail failure never blocks a booking).

---

## Demo Video

[salonflow-demo.webm](https://github.com/user-attachments/assets/ac74da9a-a2be-43bb-a6c8-db77c3b4b130)

---

## Screenshots

### Public website

| Homepage | Service Menu |
|---|---|
| ![SalonFlow homepage](docs/screenshots/home.png) | ![SalonFlow service menu](docs/screenshots/services.png) |

| About | Contact |
|---|---|
| ![SalonFlow about page](docs/screenshots/about.png) | ![SalonFlow contact page](docs/screenshots/contact.png) |

### Booking flow

| Step 1: Select a Service | Step 2: Choose a Specialist and Date |
|---|---|
| ![Select a service](docs/screenshots/booking-service.png) | ![Choose a specialist and date](docs/screenshots/booking-specialist-date.png) |

| Step 3: Select a Time |
|---|
| ![Select an appointment time](docs/screenshots/booking-time.png) |

### Admin

| Admin Login | Dashboard Overview |
|---|---|
| ![SalonFlow admin login](docs/screenshots/admin-login.png) | ![SalonFlow admin dashboard overview](docs/screenshots/admin-dashboard.png) |

---

### Security & Engineering Highlights
- **Database-Level Double-Booking Protection:** Uses a PostgreSQL `btree_gist` `EXCLUDE USING gist` constraint scoped by `(staff_id, appointment_date, tsrange(...))` so concurrent requests for the same specialist and overlapping time cannot both succeed.
- **Idempotent Booking Submissions:** Unique `idempotency_key` constraint ensures accidental double-clicks or network retries never create duplicate appointments.
- **Rate Limiting & Hardened Endpoints:** Per-IP rate limiting on login, booking, and cancellation endpoints; PII-free public reference lookup; 2-hour cancellation cutoff; security headers in Next.js.
- **Flyway Migrations:** Versioned SQL migrations (`V1`–`V7`) as the single source of truth (`hibernate.ddl-auto: validate`).

---

## Architecture

```text
SalonFlow/
├── backend/                  # Java 21 + Spring Boot 3.3 + Spring Security + Flyway
│   ├── Dockerfile            # Non-root JRE 21 container
│   └── src/main/resources/db/
│       ├── migration/        # Core schema, seed data, and staff table
│       └── pg_only/          # PostgreSQL btree_gist exclusion constraints
├── frontend/                 # Next.js 14 (App Router) + TypeScript + Tailwind CSS
│   ├── Dockerfile
│   └── src/middleware.ts     # Edge guard for /admin routes
├── .env.example              # Required environment variables
├── .github/workflows/ci.yml  # CI for Maven tests + Next.js typecheck & build
└── docker-compose.yml        # Local PostgreSQL 16
```

---

## Quick Start (Local Development)

Copy `.env.example` for reference. `JWT_SECRET` and `ADMIN_DEFAULT_PASSWORD` have no hardcoded defaults and must be provided via environment variables.

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Run the Spring Boot Backend
**Linux / macOS:**
```bash
export JWT_SECRET="$(openssl rand -base64 32)"
export ADMIN_DEFAULT_PASSWORD="ChooseAStrongPassword123!"
mvn -f backend/pom.xml spring-boot:run
```

**Windows PowerShell:**
```powershell
$env:JWT_SECRET = "ReplaceWithARandom32CharMinimumSecretKey!"
$env:ADMIN_DEFAULT_PASSWORD = "ChooseAStrongPassword123!"
mvn -f backend/pom.xml spring-boot:run
```
- API runs on `http://localhost:8080`
- The initial admin (`admin@salonflow.com` by default, or `ADMIN_DEFAULT_EMAIL`) is seeded on first startup when `admin_users` is empty.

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
npm --prefix frontend ci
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
   - `JWT_SECRET` (32+ random characters, kept constant across restarts)
   - `ADMIN_DEFAULT_EMAIL` & `ADMIN_DEFAULT_PASSWORD`
   - `JWT_COOKIE_SECURE=true`
3. **Frontend (Vercel):** Set Root Directory to `frontend`, leave `NEXT_PUBLIC_API_URL` empty, and set:
   - `BACKEND_URL=https://your-backend-url.onrender.com`
   *(Next.js rewrites `/api/*` to `BACKEND_URL`, keeping `HttpOnly` auth cookies same-origin so `middleware.ts` works seamlessly.)*
