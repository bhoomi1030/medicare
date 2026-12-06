# MediCare — Architecture & Phased Implementation Plan

## 1. System Architecture (Three-Tier)

```
+-------------------------------------------------------------------+
|  CLIENT TIER: React 19 + Vite + TypeScript + Tailwind + shadcn/ui |
|  Pages: Auth, Patient, Doctor, Pharmacist, Admin, Shared Profile  |
|  State & HTTP: AuthContext + CartContext + Axios (JWT Bearer)     |
+---------------------------------+---------------------------------+
                                  | REST / JSON (HTTPS/HTTP)
                                  v
+-------------------------------------------------------------------+
|  APPLICATION TIER: Node.js + Express + TypeScript                 |
|  Middleware: CORS, Helmet, Morgan, JWT Auth, RBAC, Zod Validate   |
|  Layers: Routes -> Controllers -> Services -> Prisma ORM          |
|  Centralized Error Handler ({ message, status, timestamp })       |
+---------------------------------+---------------------------------+
                                  | Prisma Client (Pooled TCP)
                                  v
+-------------------------------------------------------------------+
|  DATA TIER: PostgreSQL 15+                                        |
|  12 Normalized Tables + Partial Unique Indexes + CHECK Constraints|
|  Deliverables: prisma/migrations, schema.sql, seed.sql, dump.sql  |
+-------------------------------------------------------------------+
```

---

## 2. Target Monorepo Structure

```
medicare/
├── frontend/
│   ├── src/
│   │   ├── components/       # UI primitives (shadcn-style), StatusBadge, KPI cards, PrintRxModal
│   │   ├── layouts/          # Role-scoped DashboardLayout with responsive sidebar + topbar
│   │   ├── pages/            # Auth, Patient, Doctor, Pharmacist, Admin, Profile, NotFound
│   │   ├── context/          # AuthContext (JWT, role redirect), CartContext (medicine cart)
│   │   ├── hooks/            # Custom hooks (debounce, pagination)
│   │   ├── routes/           # ProtectedRoute, RoleRoute
│   │   ├── services/         # Axios instance + typed API clients per module
│   │   ├── types/            # Shared TypeScript interfaces
│   │   └── utils/            # Currency (₹), date/time formatters, CSV helpers
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/       # Includes raw SQL partial unique indexes & check constraints
│   │   └── seed.ts           # Deterministic realistic seed script
│   ├── src/
│   │   ├── config/           # env, prisma client
│   │   ├── middleware/       # auth, rbac, validate (Zod), errorHandler
│   │   ├── validators/       # Zod schemas for all endpoints
│   │   ├── services/         # Business logic + transactions (R1-R10)
│   │   ├── controllers/      # Request parsing & HTTP status codes
│   │   ├── routes/           # Express routers mounted under /api
│   │   ├── utils/            # AppError, jwt, slotGenerator, pagination
│   │   ├── app.ts            # Express app export (for Supertest integration tests)
│   │   └── server.ts         # HTTP server entry point
│   ├── tests/                # Vitest/Supertest integration tests (15 required scenarios)
│   └── package.json
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   └── medicare_dump.sql     # Mandatory full pg_dump (schema + seeded data)
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── ER_DIAGRAM.md
├── REQUIREMENTS.md
├── IMPLEMENTATION_PLAN.md
├── DATABASE_DESIGN.md
├── API_DESIGN.md
├── .env.example
├── .gitignore
└── README.md
```

---

## 3. Visual Design System (PDF Pages 1, 5, 6, 7, 8)
- **Color Palette:**
  - Sidebar & Primary Brand: Deep Teal / Pine (`#0F5156` / `#134E4A`) & Dark Navy (`#0F172A`)
  - Accent & Highlights: Emerald / Soft Mint (`#10B981`, `#D1FAE5`, `#ECFDF5`)
  - Canvas & Cards: Crisp Off-White (`#F8FAFC`) background with pure white (`#FFFFFF`) rounded cards (`rounded-xl`, `border-slate-200/80`, subtle shadow)
- **Layout:**
  - Split-screen Auth (left dark teal role cards + right clean login/register form + demo account quick-fill hints).
  - Persistent dark-teal sidebar navigation on desktop + collapsible mobile drawer, top greeting bar with notification indicator, 4-column KPI cards, clean data tables, interactive Recharts visualizations, and print-friendly modal/sheets for Prescriptions & Lab Reports.

---

## 4. Phased Implementation Plan

### Phase 1: Project Initialization & PostgreSQL Database Architecture
- Initialize Git repo, `.gitignore`, `.env.example`, and root workspaces (`backend/`, `frontend/`, `database/`, `docs/`).
- Ensure PostgreSQL is running locally (`postgresql@16`), create `medicare` database.
- Write `backend/prisma/schema.prisma` for all 12 tables and enums.
- Create initial Prisma migration + append PostgreSQL partial unique indexes (`uq_active_doctor_slot`, `uq_active_patient_slot`) and `CHECK` constraints (`stock >= 0`, `rating BETWEEN 1 AND 5`, `quantity >= 1`).
- Implement `backend/prisma/seed.ts` with all 4 demo accounts + 14+ users, 6 doctors across 6 specializations, 16+ medicines (including low-stock, zero-stock, and expired test records), 14+ mixed-status appointments, 4+ prescriptions, 4+ orders, 6+ lab tests, 5+ lab bookings, and 12+ reviews.
- Verify migration & seed execution against live PostgreSQL.

### Phase 2: Backend APIs, Auth & RBAC
- Set up Express + TypeScript, centralized error handler (`{ message, status, timestamp }`), Zod validation middleware, JWT auth middleware (`401`), and RBAC middleware (`403`).
- Implement Auth (`/api/auth/*`), Doctors & Slots (`/api/doctors/*`), Appointments (`/api/appointments/*`), Prescriptions (`/api/prescriptions/*`), Pharmacy & Orders (`/api/medicines/*`, `/api/orders/*`), Lab Tests & Bookings (`/api/lab-tests/*`, `/api/lab-bookings/*`), Dashboards & Admin (`/api/dashboard/*`, `/api/admin/*`).
- Enforce all 10 business rules (`R1`–`R10`) at the service + DB transaction level.
- Write and run automated backend integration tests (Vitest + Supertest) covering all 15 required scenarios against a real PostgreSQL test flow.

### Phase 3: Frontend Design System, Routing & Auth
- Scaffold Vite + React + TypeScript + Tailwind CSS + Lucide icons + Sonner toasts + React Router DOM.
- Build reusable UI components (Button, Card, Input, Select, Badge, Modal, Pagination, Skeleton, EmptyState, 404 page).
- Implement Axios client with JWT interceptor & 401 handler, `AuthContext`, `ProtectedRoute`, and `RoleRoute`.
- Build Split-Screen Login (with role cards + demo quick-fill) and Patient Registration pages.

### Phase 4: Patient Dashboard & Doctor Search/Profile
- Build Patient Dashboard wired to `/api/dashboard/patient` (KPI cards, Next Appointment card with Reschedule/Cancel, Quick Actions, Recent Visits table).
- Build Find Doctors page wired to `/api/doctors` (search by name/specialization/symptom, specialization chips, filters for experience/rating/fees/availability, sort, 10/page pagination).
- Build Doctor Profile page wired to `/api/doctors/:id` (bio, qualifications, weekly timings, reviews + eligible patient review form, live slot preview).

### Phase 5: Appointment Booking & Doctor Queue
- Build interactive Appointment Booking flow (`/book/:doctorId` or modal/page): calendar disabling past dates & weekly off days, live slot grid from `/api/doctors/:id/slots`, reason input, summary bar, confirmation screen with Appointment ID, and `409 Conflict` double-booking handling.
- Build Patient "My Appointments" (Upcoming/Past filters, Cancel, Reschedule, View Rx).
- Build Doctor Dashboard & "Today's Queue" (slot-ordered queue, mark `COMPLETED` / `NO_SHOW`, Write Prescription, Order Lab Test).

### Phase 6: Digital Prescriptions
- Build Doctor Prescription Editor (search active medicines from master, add/remove rows with dose, frequency, duration, quantity, instructions, medical advice, edit existing Rx).
- Build Patient "My Prescriptions" list + detailed Rx view with browser Print / PDF export (`window.print()` styled `@media print` prescription sheet) and "Order Prescribed Medicines" button.

### Phase 7: Pharmacy & Inventory Management
- Build Pharmacist Dashboard + Medicine Master CRUD (add, edit, restock, deactivate/activate, low-stock `< 10` & expired badges) + Orders management (`PENDING` -> `DELIVERED` / `CANCELLED`).
- Build Patient Pharmacy page (search/category filter, stock status badges, disabled out-of-stock/expired items, Cart drawer/checkout, Order History).

### Phase 8: Laboratory Test Module
- Build Patient Lab Tests catalog & My Lab Bookings tracker (`BOOKED` -> `SAMPLE_COLLECTED` -> `REPORT_READY`) + printable/downloadable Lab Report sheet.
- Wire Doctor "Order Lab Test" from queue/prescription workflow and Admin Lab Booking status/report updater.

### Phase 9: Admin Dashboard, Analytics & Management
- Build Admin Overview with live KPI cards, Recharts (7-day Appointments BarChart, Patients by Department DonutChart, Revenue Trend Area/LineChart), Latest Appointments, Low-stock Medicines, Recent Registrations, and CSV export.
- Build Admin management screens: Doctors CRUD + toggle availability, Patients management + toggle active, All Appointments, Prescriptions, Orders, Lab Tests, and Profile/Settings for all roles.

### Phase 10: Integration Testing, Database Dump & Documentation
- Run full backend test suite + start both backend and frontend servers.
- Verify all end-to-end user journeys and edge cases (`409` double-booking, `400` insufficient/expired stock, RBAC `401`/`403`) in a live browser.
- Generate `database/schema.sql`, `database/seed.sql`, and `database/medicare_dump.sql` (`pg_dump`), and test dropping and restoring `medicare_dump.sql` into a fresh PostgreSQL database.
- Finalize `README.md`, `docs/API_DOCUMENTATION.md`, `docs/ER_DIAGRAM.md`, and clean Git commit history.
