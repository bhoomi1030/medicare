# MediCare — Database Design Specification (PostgreSQL + Prisma)

## 1. Overview
- **Database Engine:** PostgreSQL 15+
- **ORM:** Prisma ORM (`backend/prisma/schema.prisma`)
- **Migration Strategy:** Prisma migrations (`prisma migrate dev`) augmented with raw SQL DDL in migration files for PostgreSQL-specific partial unique indexes and check constraints so both Prisma and `pg_dump` preserve all DB-level invariants.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o| doctors : "1-to-1 (role=DOCTOR)"
    users ||--o| patients : "1-to-1 (role=PATIENT)"
    doctors ||--o{ appointments : "has"
    patients ||--o{ appointments : "books"
    appointments ||--o| prescriptions : "0-or-1"
    doctors ||--o{ prescriptions : "writes"
    patients ||--o{ prescriptions : "receives"
    prescriptions ||--o{ prescription_items : "contains"
    medicines ||--o{ prescription_items : "referenced_in"
    patients ||--o{ orders : "places"
    prescriptions ||--o{ orders : "fulfilled_by (optional)"
    orders ||--o{ order_items : "contains"
    medicines ||--o{ order_items : "ordered_in"
    patients ||--o{ lab_bookings : "books"
    lab_tests ||--o{ lab_bookings : "booked_for"
    doctors ||--o{ lab_bookings : "orders (optional)"
    appointments ||--o{ lab_bookings : "linked_to (optional)"
    doctors ||--o{ reviews : "receives"
    patients ||--o{ reviews : "writes"
    appointments ||--o| reviews : "reviewed_via (optional)"
```

---

## 3. Enums

```sql
CREATE TYPE "Role" AS ENUM ('ADMIN', 'DOCTOR', 'PATIENT', 'PHARMACIST');
CREATE TYPE "AppointmentStatus" AS ENUM ('CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'DELIVERED', 'CANCELLED');
CREATE TYPE "LabBookingStatus" AS ENUM ('BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY');
```

---

## 4. Tables, Columns, Foreign Keys & Constraints

### 4.1 `users`
Stores authentication and shared identity fields for all 4 roles.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `name` | `VARCHAR(120)` | NOT NULL |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL (stored lowercase) |
| `password_hash` | `VARCHAR(255)` | NOT NULL (bcrypt hash, never plain text) |
| `phone` | `VARCHAR(15)` | NOT NULL (10-digit Indian phone validated) |
| `role` | `Role` | NOT NULL (`ADMIN`, `DOCTOR`, `PATIENT`, `PHARMACIST`) |
| `is_active` | `BOOLEAN` | NOT NULL DEFAULT `true` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.2 `doctors`
1-to-1 profile for `users` with `role = 'DOCTOR'`.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `user_id` | `INT` | UNIQUE FK -> `users(id)` ON DELETE CASCADE |
| `specialization` | `VARCHAR(100)` | NOT NULL, Indexed |
| `qualifications` | `VARCHAR(255)` | NOT NULL |
| `experience_years` | `INT` | NOT NULL, `CHECK (experience_years >= 0)` |
| `consultation_fee` | `DECIMAL(10,2)` | NOT NULL, `CHECK (consultation_fee >= 0)` |
| `rating` | `DECIMAL(3,2)` | NOT NULL DEFAULT `4.5`, `CHECK (rating >= 0 AND rating <= 5)` |
| `bio` | `TEXT` | NOT NULL DEFAULT `''` |
| `timings` | `JSONB` | NOT NULL (see JSON schema below) |
| `is_available` | `BOOLEAN` | NOT NULL DEFAULT `true` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

**`timings` JSON Structure:**
```json
{
  "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  "startTime": "09:00",
  "endTime": "17:00",
  "slotDurationMinutes": 30,
  "breakStart": "13:00",
  "breakEnd": "14:00"
}
```
Indexes: `idx_doctors_specialization`, `idx_doctors_is_available`.

### 4.3 `patients`
1-to-1 profile for `users` with `role = 'PATIENT'`.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `user_id` | `INT` | UNIQUE FK -> `users(id)` ON DELETE CASCADE |
| `age` | `INT` | NULL, `CHECK (age IS NULL OR (age >= 0 AND age <= 130))` |
| `gender` | `VARCHAR(20)` | NULL |
| `blood_group` | `VARCHAR(10)` | NULL |
| `address` | `TEXT` | NULL |
| `allergies` | `TEXT` | NULL |
| `emergency_contact` | `VARCHAR(20)` | NULL |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.4 `appointments`
Stores slot bookings and clinical queue status.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `patient_id` | `INT` | FK -> `patients(id)` NOT NULL |
| `doctor_id` | `INT` | FK -> `doctors(id)` NOT NULL |
| `appointment_date` | `DATE` | NOT NULL |
| `slot_time` | `VARCHAR(10)` | NOT NULL (24-hr `HH:MM` format, e.g., `"11:00"`) |
| `reason` | `TEXT` | NOT NULL |
| `status` | `AppointmentStatus` | NOT NULL DEFAULT `'CONFIRMED'` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

**Critical DB Constraints & Indexes:**
1. **Prevent double-booking same doctor slot:**
   ```sql
   CREATE UNIQUE INDEX uq_active_doctor_slot
   ON appointments (doctor_id, appointment_date, slot_time)
   WHERE status != 'CANCELLED';
   ```
2. **Prevent patient booking overlapping slot with another doctor (R3):**
   ```sql
   CREATE UNIQUE INDEX uq_active_patient_slot
   ON appointments (patient_id, appointment_date, slot_time)
   WHERE status != 'CANCELLED';
   ```
3. Lookup indexes: `(doctor_id, appointment_date)`, `(patient_id, appointment_date)`.

### 4.5 `prescriptions`
Digital prescription linked to an appointment, doctor, and patient.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `appointment_id` | `INT` | UNIQUE FK -> `appointments(id)` NOT NULL |
| `doctor_id` | `INT` | FK -> `doctors(id)` NOT NULL |
| `patient_id` | `INT` | FK -> `patients(id)` NOT NULL |
| `notes` | `TEXT` | NOT NULL DEFAULT `''` (medical advice) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.6 `medicines`
Pharmacy inventory master table.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `name` | `VARCHAR(150)` | NOT NULL, Indexed |
| `category` | `VARCHAR(80)` | NOT NULL, Indexed |
| `description` | `TEXT` | NOT NULL DEFAULT `''` |
| `price` | `DECIMAL(10,2)` | NOT NULL, `CHECK (price >= 0)` |
| `stock` | `INT` | NOT NULL, `CHECK (stock >= 0)` |
| `expiry_date` | `DATE` | NOT NULL |
| `is_active` | `BOOLEAN` | NOT NULL DEFAULT `true` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.7 `prescription_items`
Line items of a prescription referencing `medicines`.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `prescription_id` | `INT` | FK -> `prescriptions(id)` ON DELETE CASCADE NOT NULL |
| `medicine_id` | `INT` | FK -> `medicines(id)` NOT NULL |
| `dose` | `VARCHAR(80)` | NOT NULL (e.g., `"1 tab"`) |
| `frequency` | `VARCHAR(80)` | NOT NULL (e.g., `"Twice daily"`) |
| `duration` | `VARCHAR(80)` | NOT NULL (e.g., `"5 days"`) |
| `quantity` | `INT` | NOT NULL DEFAULT `1`, `CHECK (quantity >= 1)` |
| `instructions` | `TEXT` | NULL |

### 4.8 `orders`
Pharmacy medicine orders placed by patients.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `patient_id` | `INT` | FK -> `patients(id)` NOT NULL |
| `prescription_id` | `INT` | FK -> `prescriptions(id)` NULL |
| `total_amount` | `DECIMAL(10,2)` | NOT NULL, `CHECK (total_amount >= 0)` |
| `status` | `OrderStatus` | NOT NULL DEFAULT `'PENDING'` |
| `shipping_address` | `TEXT` | NULL |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.9 `order_items`
Line items inside a pharmacy order.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `order_id` | `INT` | FK -> `orders(id)` ON DELETE CASCADE NOT NULL |
| `medicine_id` | `INT` | FK -> `medicines(id)` NOT NULL |
| `quantity` | `INT` | NOT NULL, `CHECK (quantity >= 1)` |
| `unit_price` | `DECIMAL(10,2)` | NOT NULL, `CHECK (unit_price >= 0)` |

### 4.10 `lab_tests`
Master catalog of available laboratory tests.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `name` | `VARCHAR(150)` | UNIQUE, NOT NULL |
| `description` | `TEXT` | NOT NULL DEFAULT `''` |
| `price` | `DECIMAL(10,2)` | NOT NULL, `CHECK (price >= 0)` |
| `turnaround_hours` | `INT` | NOT NULL, `CHECK (turnaround_hours >= 1)` |
| `is_active` | `BOOLEAN` | NOT NULL DEFAULT `true` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.11 `lab_bookings`
Patient lab test bookings (self-booked or doctor-ordered).
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `patient_id` | `INT` | FK -> `patients(id)` NOT NULL |
| `lab_test_id` | `INT` | FK -> `lab_tests(id)` NOT NULL |
| `doctor_id` | `INT` | FK -> `doctors(id)` NULL |
| `appointment_id` | `INT` | FK -> `appointments(id)` NULL |
| `booking_date` | `DATE` | NOT NULL |
| `status` | `LabBookingStatus` | NOT NULL DEFAULT `'BOOKED'` |
| `report_url` | `TEXT` | NULL |
| `report_notes` | `TEXT` | NULL |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL |

### 4.12 `reviews`
Doctor reviews submitted by patients who completed an appointment.
| Column | Type | Constraints |
|---|---|---|
| `id` | `SERIAL / INT` | Primary Key |
| `doctor_id` | `INT` | FK -> `doctors(id)` NOT NULL |
| `patient_id` | `INT` | FK -> `patients(id)` NOT NULL |
| `appointment_id` | `INT` | UNIQUE FK -> `appointments(id)` NULL |
| `rating` | `INT` | NOT NULL, `CHECK (rating >= 1 AND rating <= 5)` |
| `comment` | `TEXT` | NOT NULL DEFAULT `''` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT `now()` |

---

## 5. Seed Data Specification (Minimum & Realism)

1. **Users (14+ total):**
   - `admin@medicare.in` (`admin123`, `ADMIN`)
   - `pharma@medicare.in` (`pharma123`, `PHARMACIST`)
   - `dr.rao@medicare.in` (`doctor123`, `DOCTOR` — Dr. Ananya Rao, Cardiologist)
   - 5 additional Doctors (`Dr. Vikram Khan` - Dermatologist, `Dr. Meera Iyer` - Pediatrician, `Dr. Arjun Nair` - Orthopedic, `Dr. Kavya Shah` - General Physician, `Dr. Rohit Das` - Neurologist) — 6 specializations total
   - `priya@medicare.in` (`patient123`, `PATIENT` — Priya Patel)
   - 5 additional Patients (e.g., Aarav Sharma, Rohan Mehta, Sneha Reddy, Kabir Verma, Nisha Gupta)
2. **Medicines (16+):**
   - Paracetamol 650, Cetirizine 10mg (low stock: `8`), Azithromycin 250 (out of stock: `0`), Vitamin C, Omeprazole 20mg, Amoxicillin 500mg, Atorvastatin 10mg, Metformin 500mg, Pantoprazole 40mg, Ibuprofen 400mg, Cough Syrup DX (low stock: `5`), Vitamin D3 60K, Amlodipine 5mg, Losartan 50mg, Expired Sample Med (`expiry_date` in the past for R8 validation testing), Montelukast 10mg.
3. **Appointments (14+):**
   - Today's confirmed appointments for `dr.rao@medicare.in` (so Doctor Queue has immediate real queue items).
   - Past `COMPLETED` appointments across last 7 days (for Admin 7-day chart + Revenue + Prescriptions + Reviews).
   - `CANCELLED` and `NO_SHOW` appointments for mixed status filters.
4. **Prescriptions (4+):** Linked to `COMPLETED` appointments, each with 2–4 `prescription_items`.
5. **Pharmacy Orders (4+):** Mix of `DELIVERED` and `PENDING` orders linked to patients.
6. **Lab Tests (6+):** CBC, Lipid Profile, HbA1c, Liver Function Test, Thyroid Profile, Vitamin D.
7. **Lab Bookings (5+):** Mix of `BOOKED`, `SAMPLE_COLLECTED`, and `REPORT_READY` (with sample report notes/findings).
8. **Reviews (12+):** 2–3 reviews per doctor tied to completed appointments so average ratings are backed by real rows.
