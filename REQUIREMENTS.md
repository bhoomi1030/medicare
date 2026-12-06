# MediCare — Smart Hospital & Pharmacy Management System: Requirements Specification

> Source of truth: `MediCare_Skill_Evaluation_Task (2).pdf` (12 pages)

---

## 1. Project Overview & Architecture Choice

**MediCare** is a full-stack, multi-role hospital and pharmacy management web application connecting patients, doctors, pharmacists, and administrators through a strict three-tier architecture:

- **Frontend (Presentation Tier):** React.js + Vite + TypeScript, Tailwind CSS, shadcn/ui, React Router DOM, Axios, React Hook Form + Zod, Recharts, Lucide React, Sonner / React Hot Toast.
- **Backend (Application Tier):** Node.js + Express.js + TypeScript, Prisma ORM, JWT (`jsonwebtoken`), `bcryptjs`, Zod request validation, centralized error handling, role-based access control (RBAC).
- **Database (Data Tier):** PostgreSQL 15+ with Prisma migrations, SQL check constraints, partial unique indexes, seed scripts, and mandatory `database/medicare_dump.sql` dump.

**Golden Rule:** Every screen, KPI, chart, slot list, prescription, medicine inventory count, and lab report must be backed by live PostgreSQL data via authenticated REST APIs. Zero hard-coded mock arrays in the frontend.

---

## 2. User Roles & Permissions Matrix (RBAC)

Four roles enforced on every backend route via JWT verification (`401` when missing/invalid) and role middleware (`403` when unauthorized):

| Capability | Patient | Doctor | Pharmacist | Admin |
|---|---|---|---|---|
| Self-register | Yes | No (Admin/Seed) | No (Admin/Seed) | No (Admin/Seed) |
| Login / Logout / Profile / Password | Yes | Yes | Yes | Yes |
| Search doctors, view profile & live slots | Yes | No | No | Yes |
| Book / cancel / reschedule appointments | Own only | No | No | Any |
| View today's queue & mark Complete / No-show | No | Own only | No | Yes |
| Write / edit prescriptions (linked to visit) | View own | Own visits | View | Yes |
| Manage medicines & stock (CRUD, low-stock alert) | Browse / Order | Search in Rx | Yes | Yes |
| View / fulfil medicine orders | Own only | No | Yes | Yes |
| Book lab tests, track & download reports | Own only | Order for patient | No | Yes (manage/update) |
| Manage doctors & patients (CRUD, activate/deactivate) | No | No | No | Yes |
| Admin dashboard, analytics charts & CSV export | No | No | No | Yes |

### Mandatory Demo Accounts (Seeded)
| Role | Email | Password |
|---|---|---|
| Admin | `admin@medicare.in` | `admin123` |
| Doctor | `dr.rao@medicare.in` | `doctor123` |
| Patient | `priya@medicare.in` | `patient123` |
| Pharmacist | `pharma@medicare.in` | `pharma123` |

---

## 3. Functional Modules

### M1: Authentication & RBAC
- Patient self-registration: name, email (unique), password (min 6 chars, hashed with bcrypt), phone (10-digit Indian format `^[6-9]\d{9}$`), optional age/gender/blood group.
- Login returns signed JWT (`id`, `email`, `role`, `name`) + user profile; frontend stores token and redirects by role (`/patient/dashboard`, `/doctor/dashboard`, `/pharmacist/dashboard`, `/admin/dashboard`).
- Persistent auth check via `/api/auth/me`, logout clears token, automatic 401 redirect to login on expired/invalid token.
- Profile update & change password (verifies current password before hashing new password).

### M2: Doctor Search, Listing & Profile
- Search by doctor name, specialization, or common symptom keyword (e.g., `"fever"` -> General Physician, `"chest"` -> Cardiology, `"skin"` -> Dermatology, `"child"` -> Pediatrics, `"bone"` -> Orthopedics, `"headache"` -> Neurology).
- Filters: specialization chips, minimum experience, minimum rating, fee range (min/max), availability (`today` / `tomorrow`).
- Sorting: highest rating, lowest consultation fee, highest experience.
- Pagination: 10 doctors per page (`page`, `limit`, `total`, `totalPages`).
- Only active & available doctors (`is_available = true` and `user.is_active = true`) appear in search.
- Doctor Profile page: avatar/initials, bio, qualifications, experience, consultation fee, weekly timings schedule, computed next available slot, patient reviews (2–3 seeded per doctor; only patients with a `COMPLETED` appointment can submit a review), and `Book Appointment` CTA.

### M3: Appointment Booking with Live Availability
- Step flow: Select Doctor -> Select Date (disable past dates & doctor's weekly off days) -> Fetch live available slots -> Enter reason/symptoms -> Confirm Booking -> Receive Confirmation with Appointment ID.
- Doctor's `timings` JSON defines working days (`Mon`..`Sun`), start/end times, slot duration (e.g., 30 mins), and optional break window.
- Slots already booked (`status != 'CANCELLED'`) are marked unavailable and disabled.
- Patient "My Appointments": filter Upcoming vs Past, view status (`CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`), Cancel, Reschedule (date + slot picker), View Prescription (when available).
- Doctor "Today's Queue": today's appointments ordered by `slot_time`, mark `COMPLETED` or `NO_SHOW`, click patient -> Write Prescription or Order Lab Test.

### M4: Digital Prescriptions
- Doctor creates/edits a prescription for an existing appointment belonging to that doctor (status `CONFIRMED` or `COMPLETED`; marks or links to visit).
- Enforce max 1 prescription per appointment (`appointment_id` UNIQUE).
- Prescription items reference `medicines` master with `dose`, `frequency`, `duration`, `quantity`, and optional `instructions`, plus overall medical `advice` / `notes`.
- Patient views own prescriptions, downloads/prints a formatted PDF/print view, and can click **Order Prescribed Medicines** to add available prescribed items directly to the pharmacy cart.

### M5: Pharmacy & Medicine Stock Management
- Medicine master fields: `name`, `category`, `description`, `price`, `stock`, `expiry_date`, `is_active`.
- Pharmacist / Admin can add, edit, restock, and soft-deactivate (`is_active = false`) medicines.
- Visual badges for **Low Stock** (`stock < 10`), **Out of Stock** (`stock === 0`), and **Expired** (`expiry_date < today`).
- Patient pharmacy flow: browse/search active medicines, add to cart, adjust quantity, checkout (creates `orders` + `order_items` inside a Prisma interactive transaction, atomically decrements stock, links optional `prescription_id`).
- Pharmacist views all orders, filters by status (`PENDING`, `DELIVERED`, `CANCELLED`), and updates status (`PENDING -> DELIVERED` or `CANCELLED`, restoring stock if cancelled before delivery).

### M6: Laboratory Test Management
- Master tests seeded (`CBC`, `Lipid Profile`, `HbA1c`, `Liver Function Test`, `Thyroid Profile`, `Vitamin D`) with `description`, `price`, `turnaround_hours`.
- Patient can browse tests, book a test for a date, track status (`BOOKED` -> `SAMPLE_COLLECTED` -> `REPORT_READY`), and view/download a formatted printable/PDF lab report once ready.
- Doctor can order a lab test for a patient directly from a visit/prescription screen.
- Admin (and lab workflow) can advance booking status and attach report notes/URL.

### M7: Dashboards, Analytics & Reports
- **Patient Dashboard:** Greeting + notification count, 4 KPI cards (Upcoming Appointments, Active Prescriptions, Lab Reports Ready, Monthly Medicine Spend in ₹), Next Appointment card (View Details / Reschedule / Cancel), Quick Actions, Recent Visits & Prescriptions table.
- **Doctor Dashboard:** Today's queue count, upcoming count, completed count, Today's Queue list with quick Complete / No-show / Write Rx actions, doctor profile summary.
- **Pharmacist Dashboard:** Total active medicines, low-stock count (`< 10`), expired count, pending orders count, low-stock alert table, order queue.
- **Admin Dashboard:** 4 KPI cards (Total Patients, Total Doctors, Today's Appointments, Total Revenue = completed consultation fees + non-cancelled medicine orders), Recharts visualizations (Appointments Last 7 Days bar chart, Patients by Department donut chart, Revenue Trend line/area chart), Latest Appointments table, Low-stock Medicines table, Recent Registrations table, CSV report export, full Doctor/Patient/Appointment/Medicine/Lab management.

---

## 4. Non-Negotiable Business Rules & Validations (R1–R10)

| Rule | Description | Expected Response / Enforcement |
|---|---|---|
| **R1** | No double-booking: two patients (or same patient) cannot book same doctor + date + slot while active (`status != 'CANCELLED'`). | `409 Conflict` (`"Slot already booked"`). Enforced via DB partial unique index + transaction check. |
| **R2** | Cannot book past date/time; cannot book on doctor's weekly off day or outside doctor's working hours / valid slot intervals. | `400 Bad Request` (`"Invalid date/slot"`). Backend validation. |
| **R3** | Cannot cancel/reschedule a `COMPLETED` (or `CANCELLED`/`NO_SHOW`) appointment; patient cannot book two overlapping active appointments with different doctors at the same date & slot. | `400` / `409 Conflict`. Backend transaction + patient slot check. |
| **R4** | Medicine stock never goes negative; ordering more than available stock or `stock = 0` fails. | `400 Bad Request` (`"Only X left in stock"`). Atomic transaction decrement + DB `CHECK (stock >= 0)`. |
| **R5** | Prescription can only be created/edited for an appointment that exists and belongs to that doctor; 1 prescription per appointment. | `403` / `404` / `409`. Backend ownership check + `UNIQUE(appointment_id)`. |
| **R6** | Patients only see their own appointments, prescriptions, orders, and lab bookings; doctors only see their own queue and assigned patients. | `403 Forbidden` or JWT-scoped queries (`userId` / `patientId` / `doctorId`). |
| **R7** | Unique email across all users; 10-digit Indian phone validation; password min 6 chars. | `409 Conflict` (email) / `400 Bad Request` (validation). |
| **R8** | Expired medicines (`expiry_date < today`) cannot be ordered; UI shows warning badge to pharmacist/admin. | `400 Bad Request` on checkout + UI badge. |
| **R9** | Deactivated doctor (`is_available = false` or `user.is_active = false`) is excluded from search and cannot be booked; existing historical appointments remain intact. | `404` / `400` on booking + search query filter. |
| **R10** | All list APIs support pagination (`page`, `limit=10`) and case-insensitive partial search. | Prisma `skip`/`take` + `mode: 'insensitive'`. |

---

## 5. Edge Cases Explicitly Handled
1. **Concurrent double-booking race condition:** Protected by PostgreSQL partial unique index + Prisma transaction catching Postgres unique violation (`P2002`) -> `409 Conflict`.
2. **Doctor deactivated after booking:** Existing appointments remain queryable in Patient/Doctor/Admin history; new bookings and slot queries reject deactivated doctors.
3. **Deleting a medicine used in historical prescriptions/orders:** Medicines use soft-deletion (`is_active = false`), preserving foreign key integrity for `prescription_items` and `order_items`.
4. **Account deactivation vs appointment history:** Users are soft-deactivated (`is_active = false`) rather than hard-deleted, preserving medical audit trails.

---

## 6. Deliverables & Submission Requirements
1. Clean monorepo (`frontend/`, `backend/`, `database/`, `docs/`, `README.md`, `.gitignore`, `.env.example`).
2. `database/schema.sql`, `database/seed.sql`, and `database/medicare_dump.sql` (schema + seeded data, verified drop & restore).
3. Automated backend integration tests covering all 15 critical scenarios.
4. Browser-verified end-to-end flows across all 4 roles.
5. Comprehensive `README.md` with setup steps, demo logins, tech versions, architecture, and restore instructions.
