# MediCare — API Documentation

Base URL: `http://localhost:5001/api`

All protected routes require:
```
Authorization: Bearer <jwt_token>
```

Standard error response:
```json
{
  "message": "Slot already booked. Please pick another time slot.",
  "status": 409,
  "timestamp": "2026-12-06T13:00:00.000Z"
}
```

For the full endpoint matrix, parameters, and status codes, see [API_DESIGN.md](../API_DESIGN.md).

## Quick Verification Curl Examples

### 1. Login
```bash
curl -s -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"priya@medicare.in","password":"patient123"}'
```

### 2. Search Doctors (Symptom & Specialization)
```bash
curl -s "http://localhost:5001/api/doctors?search=fever&page=1&limit=10"
```

### 3. Live Slot Availability
```bash
curl -s "http://localhost:5001/api/doctors/1/slots?date=2026-12-07"
```

### 4. Book Appointment (Returns 409 on Duplicate Slot)
```bash
curl -s -X POST http://localhost:5001/api/appointments \
  -H "Authorization: Bearer <PATIENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"doctorId":1,"appointmentDate":"2026-12-07","slotTime":"11:00","reason":"Follow-up checkup"}'
```
