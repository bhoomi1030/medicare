import bcrypt from 'bcryptjs';
import {
  AppointmentStatus,
  LabBookingStatus,
  OrderStatus,
  PrismaClient,
  Role,
} from '@prisma/client';

const prisma = new PrismaClient();

function dateOffset(daysFromToday: number): Date {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + daysFromToday)
  );
  return d;
}

async function main() {
  console.log('Seeding MediCare database...');

  // Clean existing tables in dependency order for idempotent re-seeding
  await prisma.review.deleteMany();
  await prisma.labBooking.deleteMany();
  await prisma.labTest.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.prescriptionItem.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  const [adminHash, doctorHash, patientHash, pharmaHash] = await Promise.all([
    bcrypt.hash('admin123', 10),
    bcrypt.hash('doctor123', 10),
    bcrypt.hash('patient123', 10),
    bcrypt.hash('pharma123', 10),
  ]);

  // 1. Admin & Pharmacist
  await prisma.user.create({
    data: {
      name: 'Vikram Deshmukh',
      email: 'admin@medicare.in',
      passwordHash: adminHash,
      phone: '9820011223',
      role: Role.ADMIN,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Ramesh Kulkarni',
      email: 'pharma@medicare.in',
      passwordHash: pharmaHash,
      phone: '9820011224',
      role: Role.PHARMACIST,
    },
  });

  // 2. Doctors (6 specializations)
  const doctorDefs = [
    {
      name: 'Dr. Ananya Rao',
      email: 'dr.rao@medicare.in',
      phone: '9811100001',
      specialization: 'Cardiologist',
      qualifications: 'MBBS, MD (Cardiology), DM',
      experienceYears: 14,
      consultationFee: 800,
      rating: 4.9,
      bio: 'Senior Interventional Cardiologist specializing in preventive cardiology, hypertension, and heart failure management with 14+ years of clinical experience.',
      timings: {
        workingDays: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '09:00',
        endTime: '21:30',
        slotDurationMinutes: 30,
        breakStart: '13:30',
        breakEnd: '14:30',
      },
    },
    {
      name: 'Dr. Vikram Khan',
      email: 'dr.khan@medicare.in',
      phone: '9811100002',
      specialization: 'Dermatologist',
      qualifications: 'MBBS, MD (Dermatology)',
      experienceYears: 9,
      consultationFee: 600,
      rating: 4.7,
      bio: 'Clinical and cosmetic dermatologist treating chronic eczema, acne, skin allergies, and hair disorders using evidence-based therapies.',
      timings: {
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '10:00',
        endTime: '20:30',
        slotDurationMinutes: 30,
        breakStart: '14:00',
        breakEnd: '15:00',
      },
    },
    {
      name: 'Dr. Meera Iyer',
      email: 'dr.iyer@medicare.in',
      phone: '9811100003',
      specialization: 'Pediatrician',
      qualifications: 'MBBS, MD (Pediatrics)',
      experienceYears: 12,
      consultationFee: 700,
      rating: 4.8,
      bio: 'Compassionate pediatrician focused on child nutrition, immunization schedules, newborn care, and childhood respiratory infections.',
      timings: {
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '09:00',
        endTime: '20:00',
        slotDurationMinutes: 30,
        breakStart: '13:00',
        breakEnd: '14:00',
      },
    },
    {
      name: 'Dr. Arjun Nair',
      email: 'dr.nair@medicare.in',
      phone: '9811100004',
      specialization: 'Orthopedic',
      qualifications: 'MBBS, MS (Orthopedics)',
      experienceYears: 11,
      consultationFee: 900,
      rating: 4.6,
      bio: 'Orthopedic surgeon experienced in sports injuries, joint preservation, arthroscopy, and spine rehabilitation.',
      timings: {
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        startTime: '09:30',
        endTime: '19:30',
        slotDurationMinutes: 30,
        breakStart: '13:30',
        breakEnd: '14:30',
      },
    },
    {
      name: 'Dr. Kavya Shah',
      email: 'dr.shah@medicare.in',
      phone: '9811100005',
      specialization: 'General Physician',
      qualifications: 'MBBS, DNB (Family Medicine)',
      experienceYears: 7,
      consultationFee: 500,
      rating: 4.8,
      bio: 'Primary care physician managing acute fevers, seasonal viral infections, diabetes, thyroid disorders, and preventive health checkups.',
      timings: {
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '08:30',
        endTime: '21:00',
        slotDurationMinutes: 30,
        breakStart: '13:00',
        breakEnd: '14:00',
      },
    },
    {
      name: 'Dr. Rohit Das',
      email: 'dr.das@medicare.in',
      phone: '9811100006',
      specialization: 'Neurologist',
      qualifications: 'MBBS, MD, DM (Neurology)',
      experienceYears: 15,
      consultationFee: 1000,
      rating: 4.9,
      bio: 'Senior neurologist treating migraines, epilepsy, neuropathies, stroke recovery, and movement disorders.',
      timings: {
        workingDays: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '10:00',
        endTime: '20:00',
        slotDurationMinutes: 30,
        breakStart: '14:00',
        breakEnd: '15:00',
      },
    },
  ];

  const doctors = [];
  for (const def of doctorDefs) {
    const user = await prisma.user.create({
      data: {
        name: def.name,
        email: def.email,
        passwordHash: doctorHash,
        phone: def.phone,
        role: Role.DOCTOR,
        doctor: {
          create: {
            specialization: def.specialization,
            qualifications: def.qualifications,
            experienceYears: def.experienceYears,
            consultationFee: def.consultationFee,
            rating: def.rating,
            bio: def.bio,
            timings: def.timings,
            isAvailable: true,
          },
        },
      },
      include: { doctor: true },
    });
    doctors.push(user.doctor!);
  }

  // 3. Patients (6 patients, starting with demo Priya)
  const patientDefs = [
    {
      name: 'Priya Patel',
      email: 'priya@medicare.in',
      phone: '9876543210',
      age: 28,
      gender: 'Female',
      bloodGroup: 'O+',
      address: '402 Emerald Heights, Indiranagar, Bengaluru 560038',
      allergies: 'Penicillin (mild rash)',
      emergencyContact: '9876543219',
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav@medicare.in',
      phone: '9876500002',
      age: 34,
      gender: 'Male',
      bloodGroup: 'B+',
      address: '12 Palm Grove, Bandra West, Mumbai 400050',
      allergies: 'None known',
      emergencyContact: '9876500099',
    },
    {
      name: 'Rohan Mehta',
      email: 'rohan@medicare.in',
      phone: '9876500003',
      age: 45,
      gender: 'Male',
      bloodGroup: 'A+',
      address: '78 Green Park, South Delhi 110016',
      allergies: 'Sulfa drugs',
      emergencyContact: '9876500088',
    },
    {
      name: 'Sneha Reddy',
      email: 'sneha@medicare.in',
      phone: '9876500004',
      age: 31,
      gender: 'Female',
      bloodGroup: 'AB+',
      address: '24 Jubilee Hills, Hyderabad 500033',
      allergies: 'Dust mites',
      emergencyContact: '9876500077',
    },
    {
      name: 'Kabir Verma',
      email: 'kabir@medicare.in',
      phone: '9876500005',
      age: 52,
      gender: 'Male',
      bloodGroup: 'O-',
      address: '9 Koregaon Park, Pune 411001',
      allergies: 'None known',
      emergencyContact: '9876500066',
    },
    {
      name: 'Nisha Gupta',
      email: 'nisha@medicare.in',
      phone: '9876500006',
      age: 25,
      gender: 'Female',
      bloodGroup: 'B-',
      address: '55 Salt Lake Sector V, Kolkata 700091',
      allergies: 'Aspirin',
      emergencyContact: '9876500055',
    },
  ];

  const patients = [];
  for (const def of patientDefs) {
    const user = await prisma.user.create({
      data: {
        name: def.name,
        email: def.email,
        passwordHash: patientHash,
        phone: def.phone,
        role: Role.PATIENT,
        patient: {
          create: {
            age: def.age,
            gender: def.gender,
            bloodGroup: def.bloodGroup,
            address: def.address,
            allergies: def.allergies,
            emergencyContact: def.emergencyContact,
          },
        },
      },
      include: { patient: true },
    });
    patients.push(user.patient!);
  }

  // 4. Medicines (16+ including low-stock, zero-stock, and expired)
  const medicineDefs = [
    {
      name: 'Paracetamol 650mg',
      category: 'Analgesic',
      description: 'Fever reducer and mild-to-moderate pain reliever.',
      price: 32,
      stock: 120,
      expiryDate: dateOffset(365),
    },
    {
      name: 'Cetirizine 10mg',
      category: 'Antihistamine',
      description: 'Non-drowsy relief for seasonal allergies and rhinitis.',
      price: 18,
      stock: 8, // Low stock (< 10)
      expiryDate: dateOffset(240),
    },
    {
      name: 'Azithromycin 250mg',
      category: 'Antibiotic',
      description: 'Macrolide antibiotic for bacterial respiratory infections.',
      price: 145,
      stock: 0, // Out of stock
      expiryDate: dateOffset(300),
    },
    {
      name: 'Vitamin C 500mg Chewable',
      category: 'Supplement',
      description: 'Daily immunity support and antioxidant supplement.',
      price: 45,
      stock: 85,
      expiryDate: dateOffset(400),
    },
    {
      name: 'Omeprazole 20mg',
      category: 'Gastrointestinal',
      description: 'Proton pump inhibitor for acidity and GERD relief.',
      price: 55,
      stock: 64,
      expiryDate: dateOffset(280),
    },
    {
      name: 'Amoxicillin 500mg',
      category: 'Antibiotic',
      description: 'Broad-spectrum penicillin antibiotic.',
      price: 95,
      stock: 42,
      expiryDate: dateOffset(200),
    },
    {
      name: 'Atorvastatin 10mg',
      category: 'Cardiac',
      description: 'Cholesterol-lowering statin for cardiovascular protection.',
      price: 110,
      stock: 54,
      expiryDate: dateOffset(320),
    },
    {
      name: 'Metformin 500mg SR',
      category: 'Diabetes',
      description: 'Sustained-release blood glucose regulator.',
      price: 68,
      stock: 90,
      expiryDate: dateOffset(340),
    },
    {
      name: 'Pantoprazole 40mg',
      category: 'Gastrointestinal',
      description: 'Gastric acid reducer taken before breakfast.',
      price: 72,
      stock: 48,
      expiryDate: dateOffset(270),
    },
    {
      name: 'Ibuprofen 400mg',
      category: 'Analgesic',
      description: 'Anti-inflammatory pain reliever for joint and muscle pain.',
      price: 38,
      stock: 75,
      expiryDate: dateOffset(290),
    },
    {
      name: 'Dextromethorphan Cough Syrup',
      category: 'Respiratory',
      description: 'Dry cough suppressant syrup (100 ml).',
      price: 115,
      stock: 5, // Low stock (< 10)
      expiryDate: dateOffset(180),
    },
    {
      name: 'Vitamin D3 60000 IU',
      category: 'Supplement',
      description: 'Weekly cholecalciferol softgel for bone health.',
      price: 160,
      stock: 36,
      expiryDate: dateOffset(420),
    },
    {
      name: 'Amlodipine 5mg',
      category: 'Cardiac',
      description: 'Calcium channel blocker for blood pressure control.',
      price: 62,
      stock: 70,
      expiryDate: dateOffset(350),
    },
    {
      name: 'Losartan 50mg',
      category: 'Cardiac',
      description: 'ARB antihypertensive medication.',
      price: 88,
      stock: 50,
      expiryDate: dateOffset(310),
    },
    {
      name: 'Montelukast 10mg',
      category: 'Respiratory',
      description: 'Leukotriene receptor antagonist for asthma and allergic rhinitis.',
      price: 125,
      stock: 30,
      expiryDate: dateOffset(260),
    },
    {
      name: 'Cefixime 200mg (Expired Batch)',
      category: 'Antibiotic',
      description: 'Expired stock sample — blocked from patient ordering.',
      price: 130,
      stock: 15,
      expiryDate: dateOffset(-45), // Expired for R8 testing
    },
  ];

  const medicines = [];
  for (const med of medicineDefs) {
    medicines.push(await prisma.medicine.create({ data: med }));
  }

  // 5. Appointments (14+ across today, past 6 days, and tomorrow with mixed statuses)
  const [drRao, drKhan, drIyer, drNair, drShah, drDas] = doctors;
  const [priya, aarav, rohan, sneha, kabir, nisha] = patients;

  const appt1 = await prisma.appointment.create({
    data: {
      patientId: priya.id,
      doctorId: drRao.id,
      appointmentDate: dateOffset(-5),
      slotTime: '10:00',
      reason: 'Mild chest tightness and palpitations',
      status: AppointmentStatus.COMPLETED,
    },
  });

  const appt2 = await prisma.appointment.create({
    data: {
      patientId: priya.id,
      doctorId: drShah.id,
      appointmentDate: dateOffset(-3),
      slotTime: '11:30',
      reason: 'Seasonal fever and throat irritation',
      status: AppointmentStatus.COMPLETED,
    },
  });

  const appt3 = await prisma.appointment.create({
    data: {
      patientId: aarav.id,
      doctorId: drRao.id,
      appointmentDate: dateOffset(-4),
      slotTime: '15:00',
      reason: 'Routine hypertension follow-up',
      status: AppointmentStatus.COMPLETED,
    },
  });

  const appt4 = await prisma.appointment.create({
    data: {
      patientId: rohan.id,
      doctorId: drNair.id,
      appointmentDate: dateOffset(-2),
      slotTime: '10:30',
      reason: 'Knee pain after morning jog',
      status: AppointmentStatus.COMPLETED,
    },
  });

  const appt5 = await prisma.appointment.create({
    data: {
      patientId: sneha.id,
      doctorId: drKhan.id,
      appointmentDate: dateOffset(-1),
      slotTime: '16:00',
      reason: 'Recurring skin rash on forearm',
      status: AppointmentStatus.COMPLETED,
    },
  });

  const appt6 = await prisma.appointment.create({
    data: {
      patientId: kabir.id,
      doctorId: drDas.id,
      appointmentDate: dateOffset(-6),
      slotTime: '11:00',
      reason: 'Frequent afternoon migraines',
      status: AppointmentStatus.COMPLETED,
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: nisha.id,
      doctorId: drIyer.id,
      appointmentDate: dateOffset(-2),
      slotTime: '14:30',
      reason: 'Pediatric vaccination inquiry',
      status: AppointmentStatus.CANCELLED,
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: rohan.id,
      doctorId: drShah.id,
      appointmentDate: dateOffset(-1),
      slotTime: '09:30',
      reason: 'Annual general wellness check',
      status: AppointmentStatus.NO_SHOW,
    },
  });

  // Today's queue for Dr. Rao and other doctors (evening slots so still active today)
  await prisma.appointment.create({
    data: {
      patientId: aarav.id,
      doctorId: drRao.id,
      appointmentDate: dateOffset(0),
      slotTime: '19:00',
      reason: 'Follow-up ECG & blood pressure review',
      status: AppointmentStatus.CONFIRMED,
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: priya.id,
      doctorId: drRao.id,
      appointmentDate: dateOffset(0),
      slotTime: '19:30',
      reason: 'Lipid profile review & chest checkup',
      status: AppointmentStatus.CONFIRMED,
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: kabir.id,
      doctorId: drRao.id,
      appointmentDate: dateOffset(0),
      slotTime: '20:00',
      reason: 'Resting heart rate evaluation',
      status: AppointmentStatus.CONFIRMED,
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: sneha.id,
      doctorId: drShah.id,
      appointmentDate: dateOffset(0),
      slotTime: '19:00',
      reason: 'Persistent mild fever for 2 days',
      status: AppointmentStatus.CONFIRMED,
    },
  });

  // Upcoming appointments tomorrow
  await prisma.appointment.create({
    data: {
      patientId: priya.id,
      doctorId: drKhan.id,
      appointmentDate: dateOffset(1),
      slotTime: '11:00',
      reason: 'Allergic skin patch consultation',
      status: AppointmentStatus.CONFIRMED,
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: nisha.id,
      doctorId: drDas.id,
      appointmentDate: dateOffset(1),
      slotTime: '11:30',
      reason: 'Tension headache assessment',
      status: AppointmentStatus.CONFIRMED,
    },
  });

  // 6. Prescriptions (4 linked to Completed appointments)
  const paracetamol = medicines[0];
  const cetirizine = medicines[1];
  const vitaminC = medicines[3];
  const omeprazole = medicines[4];
  const atorvastatin = medicines[6];
  const ibuprofen = medicines[9];
  const amlodipine = medicines[12];
  const montelukast = medicines[14];

  const rx1 = await prisma.prescription.create({
    data: {
      appointmentId: appt1.id,
      doctorId: drRao.id,
      patientId: priya.id,
      notes: 'Monitor blood pressure twice daily. Reduce sodium intake and review after 7 days.',
      items: {
        create: [
          {
            medicineId: amlodipine.id,
            dose: '5 mg',
            frequency: 'Once daily (morning)',
            duration: '14 days',
            quantity: 14,
            instructions: 'Take after breakfast',
          },
          {
            medicineId: atorvastatin.id,
            dose: '10 mg',
            frequency: 'Once at night',
            duration: '14 days',
            quantity: 14,
            instructions: 'Take before sleep',
          },
        ],
      },
    },
  });

  const rx2 = await prisma.prescription.create({
    data: {
      appointmentId: appt2.id,
      doctorId: drShah.id,
      patientId: priya.id,
      notes: 'Drink warm water and rest. Review if fever persists beyond 3 days.',
      items: {
        create: [
          {
            medicineId: paracetamol.id,
            dose: '1 tablet (650mg)',
            frequency: 'Twice daily',
            duration: '3 days',
            quantity: 6,
            instructions: 'After meals',
          },
          {
            medicineId: cetirizine.id,
            dose: '1 tablet (10mg)',
            frequency: 'Once at night',
            duration: '5 days',
            quantity: 5,
            instructions: 'May cause mild drowsiness',
          },
          {
            medicineId: vitaminC.id,
            dose: '1 tablet',
            frequency: 'Once daily',
            duration: '10 days',
            quantity: 10,
            instructions: 'Chewable after lunch',
          },
        ],
      },
    },
  });

  await prisma.prescription.create({
    data: {
      appointmentId: appt3.id,
      doctorId: drRao.id,
      patientId: aarav.id,
      notes: 'Continue regular morning walks (30 mins). Avoid excessive caffeine.',
      items: {
        create: [
          {
            medicineId: amlodipine.id,
            dose: '5 mg',
            frequency: 'Once daily',
            duration: '30 days',
            quantity: 30,
          },
          {
            medicineId: omeprazole.id,
            dose: '20 mg',
            frequency: 'Once before breakfast',
            duration: '15 days',
            quantity: 15,
          },
        ],
      },
    },
  });

  await prisma.prescription.create({
    data: {
      appointmentId: appt4.id,
      doctorId: drNair.id,
      patientId: rohan.id,
      notes: 'Apply ice pack for 15 minutes twice daily. Avoid high-impact running for 1 week.',
      items: {
        create: [
          {
            medicineId: ibuprofen.id,
            dose: '400 mg',
            frequency: 'Twice daily',
            duration: '5 days',
            quantity: 10,
            instructions: 'Take strictly after food',
          },
          {
            medicineId: omeprazole.id,
            dose: '20 mg',
            frequency: 'Once daily',
            duration: '5 days',
            quantity: 5,
          },
        ],
      },
    },
  });

  // 7. Pharmacy Orders (4 orders)
  await prisma.order.create({
    data: {
      patientId: priya.id,
      prescriptionId: rx1.id,
      totalAmount: Number(amlodipine.price) * 14 + Number(atorvastatin.price) * 14,
      status: OrderStatus.DELIVERED,
      shippingAddress: '402 Emerald Heights, Indiranagar, Bengaluru',
      items: {
        create: [
          { medicineId: amlodipine.id, quantity: 14, unitPrice: amlodipine.price },
          { medicineId: atorvastatin.id, quantity: 14, unitPrice: atorvastatin.price },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      patientId: priya.id,
      prescriptionId: rx2.id,
      totalAmount: Number(paracetamol.price) * 6 + Number(vitaminC.price) * 10,
      status: OrderStatus.PENDING,
      shippingAddress: '402 Emerald Heights, Indiranagar, Bengaluru',
      items: {
        create: [
          { medicineId: paracetamol.id, quantity: 6, unitPrice: paracetamol.price },
          { medicineId: vitaminC.id, quantity: 10, unitPrice: vitaminC.price },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      patientId: aarav.id,
      totalAmount: Number(montelukast.price) * 5,
      status: OrderStatus.DELIVERED,
      shippingAddress: '12 Palm Grove, Bandra West, Mumbai',
      items: {
        create: [{ medicineId: montelukast.id, quantity: 5, unitPrice: montelukast.price }],
      },
    },
  });

  await prisma.order.create({
    data: {
      patientId: sneha.id,
      totalAmount: Number(paracetamol.price) * 4 + Number(cetirizine.price) * 2,
      status: OrderStatus.PENDING,
      shippingAddress: '24 Jubilee Hills, Hyderabad',
      items: {
        create: [
          { medicineId: paracetamol.id, quantity: 4, unitPrice: paracetamol.price },
          { medicineId: cetirizine.id, quantity: 2, unitPrice: cetirizine.price },
        ],
      },
    },
  });

  // 8. Lab Tests (6+ master tests)
  const labTestDefs = [
    {
      name: 'Complete Blood Count (CBC)',
      description: 'Evaluates RBC, WBC, hemoglobin, hematocrit, and platelet counts.',
      price: 450,
      turnaroundHours: 12,
    },
    {
      name: 'Lipid Profile',
      description: 'Measures total cholesterol, HDL, LDL, and triglycerides (12h fasting).',
      price: 750,
      turnaroundHours: 24,
    },
    {
      name: 'HbA1c (Glycated Hemoglobin)',
      description: '3-month average blood glucose control indicator.',
      price: 550,
      turnaroundHours: 18,
    },
    {
      name: 'Liver Function Test (LFT)',
      description: 'Assesses SGOT, SGPT, bilirubin, albumin, and alkaline phosphatase.',
      price: 850,
      turnaroundHours: 24,
    },
    {
      name: 'Thyroid Profile (T3, T4, TSH)',
      description: 'Comprehensive thyroid hormone panel.',
      price: 650,
      turnaroundHours: 24,
    },
    {
      name: 'Vitamin D (25-Hydroxy)',
      description: 'Measures serum vitamin D deficiency or sufficiency.',
      price: 1100,
      turnaroundHours: 36,
    },
  ];

  const labTests = [];
  for (const lt of labTestDefs) {
    labTests.push(await prisma.labTest.create({ data: lt }));
  }

  // 9. Lab Bookings
  await prisma.labBooking.create({
    data: {
      patientId: priya.id,
      labTestId: labTests[1].id, // Lipid Profile
      doctorId: drRao.id,
      appointmentId: appt1.id,
      bookingDate: dateOffset(-3),
      status: LabBookingStatus.REPORT_READY,
      reportUrl: '/reports/lipid-profile-priya.pdf',
      reportNotes:
        'Total Cholesterol: 178 mg/dL (Normal), LDL: 96 mg/dL, HDL: 54 mg/dL, Triglycerides: 132 mg/dL. Healthy lipid balance.',
    },
  });

  await prisma.labBooking.create({
    data: {
      patientId: priya.id,
      labTestId: labTests[0].id, // CBC
      doctorId: drShah.id,
      appointmentId: appt2.id,
      bookingDate: dateOffset(-1),
      status: LabBookingStatus.SAMPLE_COLLECTED,
    },
  });

  await prisma.labBooking.create({
    data: {
      patientId: priya.id,
      labTestId: labTests[5].id, // Vitamin D
      bookingDate: dateOffset(1),
      status: LabBookingStatus.BOOKED,
    },
  });

  await prisma.labBooking.create({
    data: {
      patientId: aarav.id,
      labTestId: labTests[2].id, // HbA1c
      bookingDate: dateOffset(-2),
      status: LabBookingStatus.REPORT_READY,
      reportUrl: '/reports/hba1c-aarav.pdf',
      reportNotes: 'HbA1c: 5.5% (Normal non-diabetic range < 5.7%).',
    },
  });

  await prisma.labBooking.create({
    data: {
      patientId: rohan.id,
      labTestId: labTests[3].id, // LFT
      bookingDate: dateOffset(0),
      status: LabBookingStatus.BOOKED,
    },
  });

  // 10. Reviews (seeded against completed appointments + extra verified reviews)
  await prisma.review.createMany({
    data: [
      {
        doctorId: drRao.id,
        patientId: priya.id,
        appointmentId: appt1.id,
        rating: 5,
        comment: 'Dr. Rao listened patiently, explained my ECG clearly, and gave practical lifestyle advice.',
      },
      {
        doctorId: drRao.id,
        patientId: aarav.id,
        appointmentId: appt3.id,
        rating: 5,
        comment: 'Very punctual and thorough cardiac consultation. Highly recommend.',
      },
      {
        doctorId: drShah.id,
        patientId: priya.id,
        appointmentId: appt2.id,
        rating: 5,
        comment: 'Quick diagnosis and clear digital prescription. Felt better within two days.',
      },
      {
        doctorId: drNair.id,
        patientId: rohan.id,
        appointmentId: appt4.id,
        rating: 4,
        comment: 'Helpful physiotherapy guidance for my knee strain without pushing unnecessary scans.',
      },
      {
        doctorId: drKhan.id,
        patientId: sneha.id,
        appointmentId: appt5.id,
        rating: 5,
        comment: 'Gentle approach and clear explanation of skin allergy triggers.',
      },
      {
        doctorId: drDas.id,
        patientId: kabir.id,
        appointmentId: appt6.id,
        rating: 5,
        comment: 'Accurate migraine evaluation and preventive plan that really helped.',
      },
      {
        doctorId: drIyer.id,
        patientId: aarav.id,
        rating: 5,
        comment: 'Wonderful pediatrician, very reassuring with children.',
      },
      {
        doctorId: drIyer.id,
        patientId: sneha.id,
        rating: 5,
        comment: 'Detailed guidance and zero wait time.',
      },
      {
        doctorId: drKhan.id,
        patientId: rohan.id,
        rating: 4,
        comment: 'Clear treatment plan and follow-up instructions.',
      },
      {
        doctorId: drNair.id,
        patientId: kabir.id,
        rating: 5,
        comment: 'Very knowledgeable orthopedic specialist.',
      },
      {
        doctorId: drShah.id,
        patientId: nisha.id,
        rating: 5,
        comment: 'Warm and attentive general physician.',
      },
      {
        doctorId: drDas.id,
        patientId: priya.id,
        rating: 5,
        comment: 'Excellent neurological assessment and clear communication.',
      },
    ],
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
