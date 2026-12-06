# MediCare — REST API Design Specification

**Base URL:** `/api`  
**Auth Header:** `Authorization: Bearer <jwt_token>`  
**Standard Error Format:**
```json
{
  "message": "Human-readable error explanation",
  "status": 400,
  "timestamp": "2026-12-06T13:00:00.000Z",
  "errors": [{ "field": "email", "message": "Invalid email address" }]
}
```
**Standard Paginated List Format (R10):**
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 24,
    "totalPages": 3
  }
}
```

---

## 1. Health & Auth (`/api/auth`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | DB connectivity & server health check |
| `POST` | `/api/auth/register` | Public | Self-register a `PATIENT` account (`name`, `email`, `password >= 6`, `phone` 10-digit Indian format, optional `age`, `gender`, `bloodGroup`). `409` if email exists. |
| `POST` | `/api/auth/login` | Public | Email + password (+ optional role check) -> returns `{ token, user }`. `401` on invalid credentials; `403` if account inactive. |
| `GET` | `/api/auth/me` | Authenticated | Returns current user + role profile (`patient` or `doctor`). |
| `PUT` | `/api/auth/profile` | Authenticated | Update own name, phone, and role-specific profile fields (`patient`: age, gender, bloodGroup, address, allergies, emergencyContact; `doctor`: bio, qualifications, consultationFee, timings). |
| `PUT` | `/api/auth/change-password` | Authenticated | Verifies `currentPassword` and updates `passwordHash` (`newPassword >= 6`). |

---

## 2. Doctors & Availability (`/api/doctors`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/doctors` | Public / Auth | Search & filter active/available doctors (`search` matching name/specialization/symptom keywords, `specialization`, `minExperience`, `minRating`, `minFee`, `maxFee`, `availability=today\|tomorrow`, `sort=rating\|fee_asc\|experience`, `page=1`, `limit=10`). Includes computed `nextAvailableSlot`. |
| `GET` | `/api/doctors/specializations` | Public / Auth | Distinct list of active specializations from DB for filter chips. |
| `GET` | `/api/doctors/:id` | Public / Auth | Doctor profile, weekly timings, reviews list, average rating, next available slot. `404` if missing or unavailable (`is_available = false`). |
| `GET` | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Public / Auth | Live slot availability for a doctor on a given date. Returns all slots from doctor's `timings` marked `{ time, available, reason }` (`BOOKED` / `PAST` / `AVAILABLE`), or `{ workingDay: false, slots: [] }` if weekly off. Rejects past dates or inactive doctors (`400`/`404`). |
| `POST` | `/api/doctors/:id/reviews` | `PATIENT` | Submit 1–5 rating + comment; requires at least one `COMPLETED` appointment with this doctor (`403` otherwise) and prevents duplicate review per appointment (`409`). Recalculates `doctors.rating`. |

---

## 3. Appointments (`/api/appointments`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/appointments` | `PATIENT`, `ADMIN` | Book slot (`doctorId`, `appointmentDate`, `slotTime`, `reason`; `patientId` inferred from JWT for Patient). Enforces R1, R2, R3, R9 inside a Prisma transaction + DB partial unique index -> returns `201` or `409 Conflict` (`"Slot already booked"`). |
| `GET` | `/api/appointments` | Authenticated | Scoped by role: Patient sees own only; Doctor sees own queue/appointments (`date`, `today=true`, `status`, `search`, `page`, `limit`); Admin sees all with search & filters (`status`, `doctorId`, `patientId`, `date`). |
| `GET` | `/api/appointments/:id` | Authenticated | Single appointment detail with doctor, patient, and linked prescription (ownership verified via R6). |
| `PATCH` | `/api/appointments/:id/reschedule` | `PATIENT` (own), `ADMIN` | Change `appointmentDate` & `slotTime`. Blocks `COMPLETED`/`CANCELLED`/`NO_SHOW` (R3), enforces R1/R2/R9. |
| `PATCH` | `/api/appointments/:id/cancel` | `PATIENT` (own), `ADMIN` | Cancel `CONFIRMED` appointment. Returns `400` if already `COMPLETED` (R3). |
| `PATCH` | `/api/appointments/:id/status` | `DOCTOR` (own), `ADMIN` | Mark appointment `COMPLETED` or `NO_SHOW`. Returns `403` if doctor does not own the appointment. |

---

## 4. Prescriptions (`/api/prescriptions`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/prescriptions` | `DOCTOR`, `ADMIN` | Create prescription (`appointmentId`, `notes`, `items: [{ medicineId, dose, frequency, duration, quantity, instructions }]`). Enforces R5: appointment must exist & belong to doctor (`403`/`404`), max 1 prescription per appointment (`409`), active medicine check. |
| `PUT` | `/api/prescriptions/:id` | `DOCTOR` (own), `ADMIN` | Update notes & items on an existing prescription owned by the doctor. |
| `GET` | `/api/prescriptions` | Authenticated | Patient sees own only; Doctor sees prescriptions they issued; Pharmacist & Admin can view paginated list (`search`, `page`, `limit`). |
| `GET` | `/api/prescriptions/:id` | Authenticated | Detailed Rx (doctor details, qualifications, patient info, appointment date, medicines, advice). Ownership enforced for Patient/Doctor (R6). |

---

## 5. Pharmacy & Orders (`/api/medicines`, `/api/orders`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/medicines` | Authenticated | Paginated medicine list (`search`, `category`, `lowStock=true`, `expired=true`, `includeInactive` for Pharmacist/Admin only, `page`, `limit`). |
| `POST` | `/api/medicines` | `PHARMACIST`, `ADMIN` | Create medicine (`name`, `category`, `description`, `price >= 0`, `stock >= 0`, `expiryDate`). |
| `PUT` | `/api/medicines/:id` | `PHARMACIST`, `ADMIN` | Update medicine details, price, stock, or expiry date. |
| `PATCH` | `/api/medicines/:id/stock` | `PHARMACIST`, `ADMIN` | Adjust/set stock level (`stock >= 0`). |
| `PATCH` | `/api/medicines/:id/toggle-active` | `PHARMACIST`, `ADMIN` | Soft-deactivate or reactivate medicine (`isActive`). Preserves historical Rx/order FKs. |
| `POST` | `/api/orders` | `PATIENT`, `ADMIN` | Place order (`items: [{ medicineId, quantity }]`, optional `prescriptionId`, `shippingAddress`). Runs inside `prisma.$transaction`: verifies active + non-expired (R8), checks `stock >= quantity` (`400: "Only X units available in stock"`), atomically decrements stock (`UPDATE ... WHERE stock >= qty`), computes `totalAmount` from DB prices, creates `orders` + `order_items`. |
| `GET` | `/api/orders` | Authenticated | Patient sees own orders only (R6); Pharmacist & Admin see all orders (`status`, `search`, `page`, `limit`). |
| `GET` | `/api/orders/:id` | Authenticated | Order detail with items (ownership enforced for Patient). |
| `PATCH` | `/api/orders/:id/status` | `PHARMACIST`, `ADMIN` | Update status (`PENDING` -> `DELIVERED` or `CANCELLED`). Cancelling a `PENDING` order restores medicine stock inside a transaction. |

---

## 6. Laboratory Tests (`/api/lab-tests`, `/api/lab-bookings`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/lab-tests` | Authenticated | Paginated master catalog of active lab tests (`search`, `page`, `limit`). |
| `POST` | `/api/lab-tests` | `ADMIN` | Add a new lab test to catalog. |
| `PUT` | `/api/lab-tests/:id` | `ADMIN` | Update lab test price, turnaround hours, description, active status. |
| `POST` | `/api/lab-bookings` | `PATIENT`, `DOCTOR`, `ADMIN` | Patient books a lab test (`labTestId`, `bookingDate`), or Doctor orders a lab test for their patient (`patientId`, `appointmentId`, `labTestId`, `bookingDate`). Validates date >= today. |
| `GET` | `/api/lab-bookings` | Authenticated | Patient sees own bookings; Doctor sees bookings they ordered / for their appointments; Admin sees all (`status`, `search`, `page`, `limit`). |
| `GET` | `/api/lab-bookings/:id` | Authenticated | View booking & structured report details (ownership enforced). |
| `PATCH` | `/api/lab-bookings/:id/status` | `ADMIN` | Advance status (`BOOKED` -> `SAMPLE_COLLECTED` -> `REPORT_READY`) and attach `reportNotes` / `reportUrl`. |

---

## 7. Dashboards & Admin Management (`/api/dashboard`, `/api/admin`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/dashboard/patient` | `PATIENT` | Returns upcoming appointments count, active prescriptions count, lab reports ready count, monthly medicine spend, next appointment, recent visits, notification count. |
| `GET` | `/api/dashboard/doctor` | `DOCTOR` | Returns today's queue (slot-ordered), upcoming count, completed count, recent prescriptions count, doctor profile summary. |
| `GET` | `/api/dashboard/pharmacist` | `PHARMACIST`, `ADMIN` | Returns total active medicines, low-stock items (`< 10`), expired/expiring items, pending orders count, recent orders. |
| `GET` | `/api/dashboard/admin` | `ADMIN` | Returns live KPIs (`totalPatients`, `totalDoctors`, `todayAppointments`, `totalRevenue`), `appointmentsLast7Days` array, `patientsByDepartment` array, `revenueTrend` array, `latestAppointments`, `lowStockMedicines`, `recentRegistrations`. |
| `GET` | `/api/admin/doctors` | `ADMIN` | Full paginated list of all doctors (including inactive) with search. |
| `POST` | `/api/admin/doctors` | `ADMIN` | Create user (`DOCTOR`) + doctor profile in transaction (`409` on duplicate email). |
| `PUT` | `/api/admin/doctors/:id` | `ADMIN` | Edit doctor details, timings, fee, specialization, or `isAvailable` / `isActive`. |
| `PATCH` | `/api/admin/doctors/:id/status` | `ADMIN` | Activate/deactivate doctor (`isAvailable` & `user.isActive`). |
| `GET` | `/api/admin/patients` | `ADMIN` | Paginated list of all patients with search & appointment/order counts. |
| `POST` | `/api/admin/patients` | `ADMIN` | Create patient account + profile. |
| `PUT` | `/api/admin/patients/:id` | `ADMIN` | Edit patient profile & active status. |
| `PATCH` | `/api/admin/patients/:id/status` | `ADMIN` | Activate/deactivate patient (`user.isActive`). |
| `POST` | `/api/admin/users/pharmacist` | `ADMIN` | Create a Pharmacist or Admin account. |
| `GET` | `/api/admin/reports/export` | `ADMIN` | Export CSV report (`type=appointments\|orders\|medicines\|patients`) with `Content-Type: text/csv`. |
