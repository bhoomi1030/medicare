# MediCare — Smart Hospital & Pharmacy Management System

MediCare is a production-style, three-tier full-stack healthcare platform connecting **Patients**, **Doctors**, **Pharmacists**, and **Hospital Administrators** through JWT-authenticated REST APIs and a normalized PostgreSQL database.

## Live Deployment

- **Live Web App (Frontend):** https://medicare-web-vgu5.onrender.com
- **Live REST API (Backend):** https://medicare-api-stmy.onrender.com/api/health
- **GitHub Repository:** https://github.com/bhoomi1030/medicare

> *(Hosted on Render's free tier; the first API call after ~15 minutes of inactivity may take 30–50 seconds while the server wakes up.)*

---

## Technology Stack & Versions

| Layer | Technology | Version / Notes |
|---|---|---|
| **Frontend** | React + Vite + TypeScript | React `18.3`, Vite `7.x`, TypeScript `5.7` |
| **Styling & UI** | Tailwind CSS + Lucide React + Sonner | Tailwind `3.4`, responsive mobile + desktop layouts |
| **Charts & Forms** | Recharts + React Hook Form + Zod | Interactive 7-day & department charts, schema validation |
| **HTTP Client** | Axios + React Router DOM | Bearer JWT interceptor + role-guarded routing |
| **Backend** | Node.js + Express + TypeScript | Node `22.14`, Express `4.21`, Helmet, CORS, Morgan |
| **Auth & Validation** | JWT (`jsonwebtoken`) + `bcryptjs` + Zod | `401` unauthenticated, `403` wrong role, `409` conflicts |
| **Database & ORM** | PostgreSQL + Prisma ORM | PostgreSQL `16.15`, Prisma `5.22`, migrations & seed |
| **Testing** | Vitest + Supertest | 11 automated integration test suites (15+ scenarios) |

---

## Architecture (Three-Tier)

```
React + Vite + TypeScript (frontend/)
        |  HTTPS / REST JSON (Authorization: Bearer <JWT>)
Node.js + Express + TypeScript (backend/)
        |  Prisma ORM + Interactive Transactions
PostgreSQL 16 Database (medicare)
  ├── users, doctors, patients
  ├── appointments (partial unique slot indexes)
  ├── prescriptions, prescription_items
  ├── medicines (CHECK stock >= 0), orders, order_items
  └── lab_tests, lab_bookings, reviews
```

All clinical metrics, live appointment slots, medicine inventory counts, lab statuses, and admin charts are fetched directly from PostgreSQL via backend APIs—zero hard-coded mock arrays.

---

## Demo Login Credentials

| Role | Email | Password | Capabilities |
|---|---|---|---|
| **Admin** | `admin@medicare.in` | `admin123` | Hospital KPIs, 7-day & department charts, doctor/patient CRUD, CSV exports, lab report updates |
| **Doctor** | `dr.rao@medicare.in` | `doctor123` | Today's Queue in slot order, mark Complete/No-show, write/edit digital Rx, order lab tests |
| **Patient** | `priya@medicare.in` | `patient123` | Search doctors, book live slots, cancel/reschedule, print Rx, order medicines, book lab tests |
| **Pharmacist** | `pharma@medicare.in` | `pharma123` | Medicine master CRUD, low-stock (`<10`) & expiry alerts, order fulfilment / cancellation |

> Note: Only Patients can self-register via `/register`. Doctors, Pharmacists, and Admins are onboarded by Admin or database seed scripts.

---

## Folder Structure

```
medicare/
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI primitives, StatusBadge, KpiCard, Modal, Pagination
│   │   ├── context/          # AuthContext & CartContext
│   │   ├── layouts/          # Role-scoped DashboardLayout (sidebar + topbar)
│   │   ├── pages/            # Auth, Patient, Doctor, Pharmacist, Admin & Shared Profile pages
│   │   ├── routes/           # ProtectedRoute with role checks
│   │   ├── services/         # Axios instance & error helpers
│   │   ├── types/            # Shared TypeScript interfaces
│   │   └── utils/            # INR currency, date & slot formatters
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     # 12 models + enums
│   │   ├── migrations/       # Prisma migration + partial unique indexes & CHECK constraints
│   │   └── seed.ts           # Realistic deterministic seed script
│   ├── src/
│   │   ├── config/           # env & Prisma singleton
│   │   ├── controllers/      # HTTP request handlers
│   │   ├── middleware/       # authenticate, authorize, validateBody, errorHandler
│   │   ├── routes/           # Express routers mounted at /api
│   │   ├── services/         # Transactional business logic (R1–R10)
│   │   ├── utils/            # AppError, JWT, pagination, slot generator
│   │   ├── validators/       # Zod schemas
│   │   ├── app.ts            # Express app export
│   │   └── server.ts         # Server entrypoint
│   ├── tests/                # Vitest + Supertest API integration tests
│   └── package.json
├── database/
│   ├── schema.sql            # DDL-only PostgreSQL schema
│   ├── seed.sql              # Seed INSERT script
│   └── medicare_dump.sql     # Complete pg_dump (schema + seeded data)
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── ER_DIAGRAM.md
├── REQUIREMENTS.md
├── DATABASE_DESIGN.md
├── API_DESIGN.md
├── IMPLEMENTATION_PLAN.md
├── .env.example
└── .gitignore
```

---

## 10-Minute Setup & Database Restore

### 1. Environment Variables
Copy `.env.example` values into `backend/.env` and `frontend/.env`:

```bash
# backend/.env
PORT=5001
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/medicare?schema=public"
JWT_SECRET="medicare-local-dev-jwt-secret-2026"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:5173"

# frontend/.env
VITE_API_URL="http://localhost:5001/api"
```

### 2. Option A — Restore from Mandatory Database Dump (`database/medicare_dump.sql`)
```bash
createdb -h localhost -U postgres medicare
psql -h localhost -U postgres -d medicare -f database/medicare_dump.sql
```

*(To test drop & restore from scratch:)*
```bash
dropdb -h localhost -U postgres --if-exists medicare
createdb -h localhost -U postgres medicare
psql -h localhost -U postgres -d medicare -f database/medicare_dump.sql
```

### 2. Option B — Run Prisma Migrations & Seed Directly
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

### 3. Start Backend (`http://localhost:5001`)
```bash
cd backend
npm install
npm run dev
```

### 4. Start Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

### 5. Run Backend Integration Tests
```bash
cd backend
npm test
```

---

## Key Business Rules & Edge Cases Handled

- **Double-Booking Prevention (R1, R3):** Enforced both in service transactions and at the PostgreSQL level via partial unique indexes `uq_active_doctor_slot` and `uq_active_patient_slot` (`WHERE status != 'CANCELLED'`), returning HTTP `409 Conflict` (`"Slot already booked"`).
- **Working Hours, Past Dates & Weekly Offs (R2):** Slot generator and booking validator reject past dates/times, weekly off days, and out-of-hours slots with HTTP `400`.
- **Completed Appointments & Deactivated Doctors (R3, R9):** Completed appointments cannot be cancelled or rescheduled. Deactivated doctors disappear from search and cannot accept new bookings while keeping historical appointments intact.
- **Pharmacy Stock & Expiry Integrity (R4, R8):** Order checkout runs inside `prisma.$transaction` using atomic conditional decrements (`stock >= qty`) backed by `CHECK (stock >= 0)`. Expired (`expiry_date < today`), out-of-stock, or insufficient-stock orders fail with HTTP `400`.
- **Prescription & Data Ownership (R5, R6):** Patients can only view their own appointments, prescriptions, orders, and lab bookings; doctors can only manage their own queue and write at most 1 prescription per owned appointment.
- **Soft-Deletion Integrity:** Medicines and user accounts use `is_active` flags instead of hard deletion so historical prescriptions, orders, and clinical history remain intact.

---

## Known Limitations & Out-of-Scope Items

- Payment processing, SMS/email reminders, and video consultations are intentionally out of scope per the evaluation specification.
- Prescription and lab report PDF downloads use browser print-to-PDF styling (`window.print()`) rather than server-side binary PDF generation.
- For complete API specs and ER diagram, see [API_DESIGN.md](API_DESIGN.md) and [DATABASE_DESIGN.md](DATABASE_DESIGN.md).
