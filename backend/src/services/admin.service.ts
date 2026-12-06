import bcrypt from 'bcryptjs';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination';
import { formatDbDate } from '../utils/slots';
import { sanitizeUser } from './auth.service';

const SALT_ROUNDS = 10;

export async function adminListDoctors(query: Record<string, unknown>) {
  const pagination = parsePagination(query, 10, 100);
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const where: Prisma.DoctorWhereInput = {};
  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
      { specialization: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.doctor.count({ where }),
    prisma.doctor.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true },
        },
        _count: { select: { appointments: true, reviews: true } },
      },
    }),
  ]);

  const formatted = rows.map((d) => ({
    id: d.id,
    userId: d.userId,
    name: d.user.name,
    email: d.user.email,
    phone: d.user.phone,
    isActive: d.user.isActive,
    specialization: d.specialization,
    qualifications: d.qualifications,
    experienceYears: d.experienceYears,
    consultationFee: Number(d.consultationFee),
    rating: Number(d.rating),
    bio: d.bio,
    timings: d.timings,
    isAvailable: d.isAvailable,
    appointmentCount: d._count.appointments,
    reviewCount: d._count.reviews,
    createdAt: d.user.createdAt,
  }));

  return formatPaginatedResponse(formatted, total, pagination);
}

export async function adminCreateDoctor(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: number;
  bio: string;
  timings: object;
  isAvailable?: boolean;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existing) throw new AppError('Email address is already registered.', 409);

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      phone: input.phone,
      role: Role.DOCTOR,
      doctor: {
        create: {
          specialization: input.specialization,
          qualifications: input.qualifications,
          experienceYears: input.experienceYears,
          consultationFee: input.consultationFee,
          bio: input.bio,
          timings: input.timings,
          isAvailable: input.isAvailable ?? true,
        },
      },
    },
    include: { doctor: true },
  });

  return sanitizeUser(user);
}

export async function adminUpdateDoctor(
  doctorId: number,
  input: Record<string, unknown>
) {
  const existing = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { user: true },
  });
  if (!existing) throw new AppError('Doctor not found.', 404);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: existing.userId },
      data: {
        ...(input.name !== undefined ? { name: String(input.name) } : {}),
        ...(input.phone !== undefined ? { phone: String(input.phone) } : {}),
        ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
      },
    });

    return tx.doctor.update({
      where: { id: doctorId },
      data: {
        ...(input.specialization !== undefined
          ? { specialization: String(input.specialization) }
          : {}),
        ...(input.qualifications !== undefined
          ? { qualifications: String(input.qualifications) }
          : {}),
        ...(input.experienceYears !== undefined
          ? { experienceYears: Number(input.experienceYears) }
          : {}),
        ...(input.consultationFee !== undefined
          ? { consultationFee: Number(input.consultationFee) }
          : {}),
        ...(input.bio !== undefined ? { bio: String(input.bio) } : {}),
        ...(input.timings !== undefined ? { timings: input.timings as object } : {}),
        ...(input.isAvailable !== undefined
          ? { isAvailable: Boolean(input.isAvailable) }
          : {}),
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, isActive: true },
        },
      },
    });
  });

  return {
    ...updated,
    consultationFee: Number(updated.consultationFee),
    rating: Number(updated.rating),
  };
}

export async function adminToggleDoctorStatus(doctorId: number) {
  const doc = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { user: true },
  });
  if (!doc) throw new AppError('Doctor not found.', 404);

  const nextState = !doc.isAvailable;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: doc.userId },
      data: { isActive: nextState },
    });
    return tx.doctor.update({
      where: { id: doctorId },
      data: { isAvailable: nextState },
      include: { user: { select: { id: true, name: true, email: true, isActive: true } } },
    });
  });

  return {
    id: updated.id,
    name: updated.user.name,
    isAvailable: updated.isAvailable,
    isActive: updated.user.isActive,
  };
}

export async function adminListPatients(query: Record<string, unknown>) {
  const pagination = parsePagination(query, 10, 100);
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const where: Prisma.PatientWhereInput = {};
  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
      { user: { phone: { contains: search, mode: 'insensitive' } } },
      { bloodGroup: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.patient.count({ where }),
    prisma.patient.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true },
        },
        _count: { select: { appointments: true, orders: true, labBookings: true } },
      },
    }),
  ]);

  const formatted = rows.map((p) => ({
    id: p.id,
    userId: p.userId,
    name: p.user.name,
    email: p.user.email,
    phone: p.user.phone,
    isActive: p.user.isActive,
    age: p.age,
    gender: p.gender,
    bloodGroup: p.bloodGroup,
    address: p.address,
    allergies: p.allergies,
    emergencyContact: p.emergencyContact,
    appointmentCount: p._count.appointments,
    orderCount: p._count.orders,
    labBookingCount: p._count.labBookings,
    createdAt: p.user.createdAt,
  }));

  return formatPaginatedResponse(formatted, total, pagination);
}

export async function adminCreatePatient(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
  age?: number;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  allergies?: string;
  emergencyContact?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existing) throw new AppError('Email address is already registered.', 409);

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      phone: input.phone,
      role: Role.PATIENT,
      patient: {
        create: {
          age: input.age ?? null,
          gender: input.gender ?? null,
          bloodGroup: input.bloodGroup ?? null,
          address: input.address ?? null,
          allergies: input.allergies ?? null,
          emergencyContact: input.emergencyContact ?? null,
        },
      },
    },
    include: { patient: true },
  });

  return sanitizeUser(user);
}

export async function adminUpdatePatient(
  patientId: number,
  input: Record<string, unknown>
) {
  const existing = await prisma.patient.findUnique({
    where: { id: patientId },
    include: { user: true },
  });
  if (!existing) throw new AppError('Patient not found.', 404);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: existing.userId },
      data: {
        ...(input.name !== undefined ? { name: String(input.name) } : {}),
        ...(input.phone !== undefined ? { phone: String(input.phone) } : {}),
        ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
      },
    });

    return tx.patient.update({
      where: { id: patientId },
      data: {
        ...(input.age !== undefined ? { age: input.age as number | null } : {}),
        ...(input.gender !== undefined ? { gender: input.gender as string | null } : {}),
        ...(input.bloodGroup !== undefined
          ? { bloodGroup: input.bloodGroup as string | null }
          : {}),
        ...(input.address !== undefined ? { address: input.address as string | null } : {}),
        ...(input.allergies !== undefined
          ? { allergies: input.allergies as string | null }
          : {}),
        ...(input.emergencyContact !== undefined
          ? {
              emergencyContact:
                input.emergencyContact === '' ? null : (input.emergencyContact as string | null),
            }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
      },
    });
  });

  return updated;
}

export async function adminTogglePatientStatus(patientId: number) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    include: { user: true },
  });
  if (!patient) throw new AppError('Patient not found.', 404);

  const updated = await prisma.user.update({
    where: { id: patient.userId },
    data: { isActive: !patient.user.isActive },
  });

  return {
    id: patient.id,
    name: updated.name,
    isActive: updated.isActive,
  };
}

export async function adminCreateStaff(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'ADMIN' | 'PHARMACIST';
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existing) throw new AppError('Email address is already registered.', 409);

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const created = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      phone: input.phone,
      role: input.role,
    },
  });

  return sanitizeUser(created);
}

function escapeCsv(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportAdminCsv(type: string) {
  if (type === 'appointments') {
    const rows = await prisma.appointment.findMany({
      orderBy: [{ appointmentDate: 'desc' }, { slotTime: 'asc' }],
      include: {
        doctor: { include: { user: { select: { name: true } } } },
        patient: { include: { user: { select: { name: true } } } },
      },
    });
    const header = 'ID,Date,Slot,Patient,Doctor,Specialization,Fee,Status,Reason';
    const lines = rows.map((r) =>
      [
        r.id,
        formatDbDate(r.appointmentDate),
        r.slotTime,
        r.patient.user.name,
        r.doctor.user.name,
        r.doctor.specialization,
        Number(r.doctor.consultationFee),
        r.status,
        r.reason,
      ]
        .map(escapeCsv)
        .join(',')
    );
    return { filename: 'medicare_appointments.csv', csv: [header, ...lines].join('\n') };
  }

  if (type === 'medicines') {
    const rows = await prisma.medicine.findMany({ orderBy: { name: 'asc' } });
    const header = 'ID,Name,Category,Price,Stock,ExpiryDate,Active';
    const lines = rows.map((m) =>
      [
        m.id,
        m.name,
        m.category,
        Number(m.price),
        m.stock,
        formatDbDate(m.expiryDate),
        m.isActive,
      ]
        .map(escapeCsv)
        .join(',')
    );
    return { filename: 'medicare_medicines.csv', csv: [header, ...lines].join('\n') };
  }

  if (type === 'orders') {
    const rows = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { patient: { include: { user: { select: { name: true } } } } },
    });
    const header = 'OrderID,Patient,TotalAmount,Status,CreatedAt';
    const lines = rows.map((o) =>
      [o.id, o.patient.user.name, Number(o.totalAmount), o.status, o.createdAt.toISOString()]
        .map(escapeCsv)
        .join(',')
    );
    return { filename: 'medicare_orders.csv', csv: [header, ...lines].join('\n') };
  }

  // default: patients
  const rows = await prisma.patient.findMany({
    orderBy: { createdAt: 'desc' },
    include: { user: true },
  });
  const header = 'PatientID,Name,Email,Phone,Age,Gender,BloodGroup,Active';
  const lines = rows.map((p) =>
    [
      p.id,
      p.user.name,
      p.user.email,
      p.user.phone,
      p.age ?? '',
      p.gender ?? '',
      p.bloodGroup ?? '',
      p.user.isActive,
    ]
      .map(escapeCsv)
      .join(',')
  );
  return { filename: 'medicare_patients.csv', csv: [header, ...lines].join('\n') };
}
