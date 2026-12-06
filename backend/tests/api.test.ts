import request from 'supertest';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

function formatDateOffset(days: number): string {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days)
  );
  return d.toISOString().slice(0, 10);
}

// Find next working day for Dr. Rao (Mon, Tue, Thu, Fri, Sat, Sun — off on Wed)
function getNextDrRaoWorkingDate(minOffsetDays = 2): string {
  for (let offset = minOffsetDays; offset < minOffsetDays + 7; offset++) {
    const dateStr = formatDateOffset(offset);
    const day = new Date(`${dateStr}T00:00:00Z`).getUTCDay(); // 3 === Wed
    if (day !== 3) return dateStr;
  }
  return formatDateOffset(minOffsetDays);
}

function getNextWednesdayDate(): string {
  for (let offset = 1; offset <= 14; offset++) {
    const dateStr = formatDateOffset(offset);
    const day = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
    if (day === 3) return dateStr;
  }
  return formatDateOffset(3);
}

describe('MediCare Full-Stack API Integration Tests', () => {
  let adminToken = '';
  let doctorToken = '';
  let patientToken = '';
  let secondPatientToken = '';
  let pharmacistToken = '';

  let drRaoId = 0;
  let bookedAppointmentId = 0;
  let createdPrescriptionId = 0;
  let createdOrderId = 0;
  const testSlotDate = getNextDrRaoWorkingDate(2);
  const testSlotTime = '11:00';

  const uniqueSuffix = Date.now();
  const regEmail = `test.patient.${uniqueSuffix}@medicare.in`;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up test-created records so seeded DB stays clean
    if (createdOrderId) {
      await prisma.order.delete({ where: { id: createdOrderId } }).catch(() => {});
    }
    if (createdPrescriptionId) {
      await prisma.prescription
        .delete({ where: { id: createdPrescriptionId } })
        .catch(() => {});
    }
    if (bookedAppointmentId) {
      await prisma.appointment
        .delete({ where: { id: bookedAppointmentId } })
        .catch(() => {});
    }
    await prisma.user
      .deleteMany({
        where: {
          email: { in: [regEmail, `admin.created.${uniqueSuffix}@medicare.in`] },
        },
      })
      .catch(() => {});
    await prisma.$disconnect();
  });

  it('1. Registers a new patient and rejects duplicate email / invalid phone', async () => {
    const badPhoneRes = await request(app).post('/api/auth/register').send({
      name: 'Invalid Phone',
      email: `bad.${uniqueSuffix}@medicare.in`,
      password: 'password123',
      phone: '12345',
    });
    expect(badPhoneRes.status).toBe(400);

    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Patient',
      email: regEmail,
      password: 'password123',
      phone: '9876512345',
      age: 29,
      gender: 'Female',
      bloodGroup: 'A+',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('PATIENT');
    secondPatientToken = res.body.token;

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Test Patient Dup',
      email: regEmail,
      password: 'password123',
      phone: '9876512345',
    });
    expect(dupRes.status).toBe(409);
  });

  it('2. Logs in all four demo roles successfully', async () => {
    const [adminRes, docRes, patRes, pharmaRes] = await Promise.all([
      request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@medicare.in', password: 'admin123' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'dr.rao@medicare.in', password: 'doctor123' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'priya@medicare.in', password: 'patient123' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'pharma@medicare.in', password: 'pharma123' }),
    ]);

    expect(adminRes.status).toBe(200);
    expect(docRes.status).toBe(200);
    expect(patRes.status).toBe(200);
    expect(pharmaRes.status).toBe(200);

    adminToken = adminRes.body.token;
    doctorToken = docRes.body.token;
    patientToken = patRes.body.token;
    pharmacistToken = pharmaRes.body.token;
    drRaoId = docRes.body.user.doctor.id;

    expect(adminRes.body.user.role).toBe('ADMIN');
    expect(docRes.body.user.role).toBe('DOCTOR');
    expect(patRes.body.user.role).toBe('PATIENT');
    expect(pharmaRes.body.user.role).toBe('PHARMACIST');
  });

  it('3. Enforces 401 for unauthenticated access and 403 for wrong roles', async () => {
    const unauth = await request(app).get('/api/dashboard/admin');
    expect(unauth.status).toBe(401);

    const patientToAdmin = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(patientToAdmin.status).toBe(403);

    const pharmaToDoctor = await request(app)
      .get('/api/dashboard/doctor')
      .set('Authorization', `Bearer ${pharmacistToken}`);
    expect(pharmaToDoctor.status).toBe(403);
  });

  it('4. Prevents patient from accessing another patient records (R6)', async () => {
    const priyaAppts = await request(app)
      .get('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(priyaAppts.status).toBe(200);
    const priyaApptId = priyaAppts.body.data[0].id;

    const otherPatientFetch = await request(app)
      .get(`/api/appointments/${priyaApptId}`)
      .set('Authorization', `Bearer ${secondPatientToken}`);
    expect(otherPatientFetch.status).toBe(403);

    const priyaRx = await request(app)
      .get('/api/prescriptions')
      .set('Authorization', `Bearer ${patientToken}`);
    const priyaRxId = priyaRx.body.data[0].id;

    const otherPatientRx = await request(app)
      .get(`/api/prescriptions/${priyaRxId}`)
      .set('Authorization', `Bearer ${secondPatientToken}`);
    expect(otherPatientRx.status).toBe(403);
  });

  it('5. Books an appointment and marks slot unavailable in live slots', async () => {
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        doctorId: drRaoId,
        appointmentDate: testSlotDate,
        slotTime: testSlotTime,
        reason: 'Routine cardiac consultation test',
      });
    expect(bookRes.status).toBe(201);
    bookedAppointmentId = bookRes.body.appointment.id;

    const slotsRes = await request(app).get(
      `/api/doctors/${drRaoId}/slots?date=${testSlotDate}`
    );
    expect(slotsRes.status).toBe(200);
    const bookedSlot = slotsRes.body.slots.find(
      (s: { time: string }) => s.time === testSlotTime
    );
    expect(bookedSlot.available).toBe(false);
    expect(bookedSlot.reason).toBe('BOOKED');
  });

  it('6. Rejects duplicate appointment booking with HTTP 409 (R1)', async () => {
    const dupRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${secondPatientToken}`)
      .send({
        doctorId: drRaoId,
        appointmentDate: testSlotDate,
        slotTime: testSlotTime,
        reason: 'Double booking attempt',
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.message.toLowerCase()).toContain('booked');
  });

  it('7. Rejects past dates and doctor weekly off days (R2)', async () => {
    const pastDate = formatDateOffset(-2);
    const pastRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        doctorId: drRaoId,
        appointmentDate: pastDate,
        slotTime: '10:00',
        reason: 'Past booking attempt',
      });
    expect(pastRes.status).toBe(400);

    const wedDate = getNextWednesdayDate();
    const offRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        doctorId: drRaoId,
        appointmentDate: wedDate,
        slotTime: '10:00',
        reason: 'Weekly off booking attempt',
      });
    expect(offRes.status).toBe(400);
  });

  it('8. Doctor completes appointment and cannot cancel completed appointment (R3)', async () => {
    const completeRes = await request(app)
      .patch(`/api/appointments/${bookedAppointmentId}/status`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ status: 'COMPLETED' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.appointment.status).toBe('COMPLETED');

    const cancelCompletedRes = await request(app)
      .patch(`/api/appointments/${bookedAppointmentId}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(cancelCompletedRes.status).toBe(400);
  });

  it('9 & 10. Doctor creates prescription and patient views their prescription (R5, R6)', async () => {
    const medsRes = await request(app)
      .get('/api/medicines?search=Paracetamol')
      .set('Authorization', `Bearer ${doctorToken}`);
    const paracetamolId = medsRes.body.data[0].id;

    const rxRes = await request(app)
      .post('/api/prescriptions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        appointmentId: bookedAppointmentId,
        notes: 'Take rest and monitor BP',
        items: [
          {
            medicineId: paracetamolId,
            dose: '650 mg',
            frequency: 'Twice daily',
            duration: '3 days',
            quantity: 6,
          },
        ],
      });
    expect(rxRes.status).toBe(201);
    createdPrescriptionId = rxRes.body.prescription.id;

    const dupRxRes = await request(app)
      .post('/api/prescriptions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        appointmentId: bookedAppointmentId,
        notes: 'Duplicate Rx',
        items: [
          {
            medicineId: paracetamolId,
            dose: '650 mg',
            frequency: 'Once daily',
            duration: '2 days',
            quantity: 2,
          },
        ],
      });
    expect(dupRxRes.status).toBe(409);

    const viewRxRes = await request(app)
      .get(`/api/prescriptions/${createdPrescriptionId}`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(viewRxRes.status).toBe(200);
    expect(viewRxRes.body.prescription.items[0].medicine.name).toContain('Paracetamol');
  });

  it('11, 12, 13, 14. Medicine ordering, stock decrement, insufficient/out-of-stock, and expired check (R4, R8)', async () => {
    const medsRes = await request(app)
      .get('/api/medicines?limit=50')
      .set('Authorization', `Bearer ${patientToken}`);
    const allMeds = medsRes.body.data as Array<{
      id: number;
      name: string;
      stock: number;
      isExpired: boolean;
    }>;

    const paracetamol = allMeds.find((m) => m.name.includes('Paracetamol'))!;
    const cetirizine = allMeds.find((m) => m.name.includes('Cetirizine'))!;
    const outOfStockMed = allMeds.find((m) => m.stock === 0)!;
    const expiredMed = allMeds.find((m) => m.isExpired)!;

    // 14. Expired medicine fails
    const expiredOrderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ items: [{ medicineId: expiredMed.id, quantity: 1 }] });
    expect(expiredOrderRes.status).toBe(400);

    // 12a. Out-of-stock medicine fails
    const zeroOrderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ items: [{ medicineId: outOfStockMed.id, quantity: 1 }] });
    expect(zeroOrderRes.status).toBe(400);

    // 12b. Ordering more than available stock fails
    const overOrderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ items: [{ medicineId: cetirizine.id, quantity: cetirizine.stock + 5 }] });
    expect(overOrderRes.status).toBe(400);
    expect(overOrderRes.body.message).toContain(`Only ${cetirizine.stock}`);

    // 11 & 13. Valid order succeeds and decrements stock
    const initialStock = paracetamol.stock;
    const orderQty = 2;
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        prescriptionId: createdPrescriptionId,
        items: [{ medicineId: paracetamol.id, quantity: orderQty }],
      });
    expect(orderRes.status).toBe(201);
    createdOrderId = orderRes.body.order.id;

    const updatedMed = await prisma.medicine.findUnique({
      where: { id: paracetamol.id },
    });
    expect(updatedMed?.stock).toBe(initialStock - orderQty);

    // Restore stock back cleanly by cancelling the test order via pharmacist
    const cancelOrderRes = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${pharmacistToken}`)
      .send({ status: 'CANCELLED' });
    expect(cancelOrderRes.status).toBe(200);
  });

  it('15. Admin dashboard metrics reflect actual database records', async () => {
    const beforeDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(beforeDash.status).toBe(200);
    const beforePatients = beforeDash.body.kpis.totalPatients;

    const createPatRes = await request(app)
      .post('/api/admin/patients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Admin Added Patient',
        email: `admin.created.${uniqueSuffix}@medicare.in`,
        password: 'password123',
        phone: '9876598765',
        age: 40,
        gender: 'Male',
      });
    expect(createPatRes.status).toBe(201);

    const afterDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(afterDash.status).toBe(200);
    expect(afterDash.body.kpis.totalPatients).toBe(beforePatients + 1);
  });
});
