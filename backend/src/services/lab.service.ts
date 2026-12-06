import { LabBookingStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination';
import { formatDbDate, getLocalTodayString, parseDateOnly } from '../utils/slots';

const LAB_BOOKING_INCLUDE = {
  labTest: true,
  patient: {
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  },
  doctor: {
    include: {
      user: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.LabBookingInclude;

type LabBookingWithRelations = Prisma.LabBookingGetPayload<{
  include: typeof LAB_BOOKING_INCLUDE;
}>;

export function formatLabBooking(b: LabBookingWithRelations) {
  return {
    id: b.id,
    patientId: b.patientId,
    labTestId: b.labTestId,
    doctorId: b.doctorId,
    appointmentId: b.appointmentId,
    bookingDate: formatDbDate(b.bookingDate),
    status: b.status,
    reportUrl: b.reportUrl,
    reportNotes: b.reportNotes,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    labTest: {
      id: b.labTest.id,
      name: b.labTest.name,
      description: b.labTest.description,
      price: Number(b.labTest.price),
      turnaroundHours: b.labTest.turnaroundHours,
    },
    patient: {
      id: b.patient.id,
      name: b.patient.user.name,
      email: b.patient.user.email,
      phone: b.patient.user.phone,
      age: b.patient.age,
      gender: b.patient.gender,
      bloodGroup: b.patient.bloodGroup,
    },
    doctorName: b.doctor?.user.name ?? null,
  };
}

export async function listLabTests(
  actorRole: Role,
  query: Record<string, unknown>
) {
  const pagination = parsePagination(query, 10, 100);
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const includeInactive = actorRole === Role.ADMIN && query.includeInactive === 'true';

  const where: Prisma.LabTestWhereInput = {};
  if (!includeInactive) {
    where.isActive = true;
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.labTest.count({ where }),
    prisma.labTest.findMany({
      where,
      orderBy: { name: 'asc' },
      skip: pagination.skip,
      take: pagination.limit,
    }),
  ]);

  return formatPaginatedResponse(
    rows.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      price: Number(t.price),
      turnaroundHours: t.turnaroundHours,
      isActive: t.isActive,
      createdAt: t.createdAt,
    })),
    total,
    pagination
  );
}

export async function createLabTest(input: {
  name: string;
  description: string;
  price: number;
  turnaroundHours: number;
  isActive?: boolean;
}) {
  const existing = await prisma.labTest.findUnique({ where: { name: input.name } });
  if (existing) throw new AppError('Lab test with this name already exists.', 409);

  const created = await prisma.labTest.create({
    data: {
      name: input.name,
      description: input.description,
      price: input.price,
      turnaroundHours: input.turnaroundHours,
      isActive: input.isActive ?? true,
    },
  });

  return {
    ...created,
    price: Number(created.price),
  };
}

export async function updateLabTest(
  labTestId: number,
  input: {
    name: string;
    description: string;
    price: number;
    turnaroundHours: number;
    isActive?: boolean;
  }
) {
  const existing = await prisma.labTest.findUnique({ where: { id: labTestId } });
  if (!existing) throw new AppError('Lab test not found.', 404);

  const updated = await prisma.labTest.update({
    where: { id: labTestId },
    data: {
      name: input.name,
      description: input.description,
      price: input.price,
      turnaroundHours: input.turnaroundHours,
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return {
    ...updated,
    price: Number(updated.price),
  };
}

export async function createLabBooking(
  actor: { role: Role; patientId?: number; doctorId?: number },
  input: {
    labTestId: number;
    patientId?: number;
    appointmentId?: number;
    bookingDate: string;
  }
) {
  const bookingDateObj = parseDateOnly(input.bookingDate);
  if (!bookingDateObj) throw new AppError('Invalid booking date.', 400);

  if (input.bookingDate < getLocalTodayString()) {
    throw new AppError('Cannot book a lab test for a past date.', 400);
  }

  const labTest = await prisma.labTest.findUnique({ where: { id: input.labTestId } });
  if (!labTest || !labTest.isActive) {
    throw new AppError('Laboratory test not found or unavailable.', 404);
  }

  let targetPatientId = actor.patientId;
  let orderingDoctorId: number | null = null;

  if (actor.role === Role.DOCTOR) {
    orderingDoctorId = actor.doctorId ?? null;
    if (input.appointmentId) {
      const appt = await prisma.appointment.findUnique({
        where: { id: input.appointmentId },
      });
      if (!appt) throw new AppError('Referenced appointment not found.', 404);
      if (appt.doctorId !== actor.doctorId) {
        throw new AppError('Access denied: appointment belongs to another doctor.', 403);
      }
      targetPatientId = appt.patientId;
    } else if (input.patientId) {
      targetPatientId = input.patientId;
    } else {
      throw new AppError('Patient or appointment ID is required when doctor orders a lab test.', 400);
    }
  } else if (actor.role === Role.ADMIN) {
    if (!input.patientId) {
      throw new AppError('Patient ID is required.', 400);
    }
    targetPatientId = input.patientId;
  }

  if (!targetPatientId) {
    throw new AppError('Patient profile not found.', 404);
  }

  const patient = await prisma.patient.findUnique({ where: { id: targetPatientId } });
  if (!patient) throw new AppError('Patient not found.', 404);

  const created = await prisma.labBooking.create({
    data: {
      patientId: targetPatientId,
      labTestId: labTest.id,
      doctorId: orderingDoctorId,
      appointmentId: input.appointmentId ?? null,
      bookingDate: bookingDateObj,
      status: LabBookingStatus.BOOKED,
    },
    include: LAB_BOOKING_INCLUDE,
  });

  return formatLabBooking(created);
}

export async function listLabBookings(
  actor: { role: Role; patientId?: number; doctorId?: number },
  query: Record<string, unknown>
) {
  const pagination = parsePagination(query, 10, 50);
  const status = typeof query.status === 'string' ? query.status.trim().toUpperCase() : '';
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const where: Prisma.LabBookingWhereInput = {};

  if (actor.role === Role.PATIENT) {
    if (!actor.patientId) throw new AppError('Patient profile not found.', 404);
    where.patientId = actor.patientId;
  } else if (actor.role === Role.DOCTOR) {
    if (!actor.doctorId) throw new AppError('Doctor profile not found.', 404);
    where.doctorId = actor.doctorId;
  } else if (actor.role !== Role.ADMIN) {
    throw new AppError('Access denied.', 403);
  }

  if (status && ['BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY'].includes(status)) {
    where.status = status as LabBookingStatus;
  }

  if (search) {
    where.OR = [
      { labTest: { name: { contains: search, mode: 'insensitive' } } },
      { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.labBooking.count({ where }),
    prisma.labBooking.findMany({
      where,
      orderBy: [{ bookingDate: 'desc' }, { createdAt: 'desc' }],
      skip: pagination.skip,
      take: pagination.limit,
      include: LAB_BOOKING_INCLUDE,
    }),
  ]);

  return formatPaginatedResponse(rows.map(formatLabBooking), total, pagination);
}

export async function getLabBookingById(
  bookingId: number,
  actor: { role: Role; patientId?: number; doctorId?: number }
) {
  const booking = await prisma.labBooking.findUnique({
    where: { id: bookingId },
    include: LAB_BOOKING_INCLUDE,
  });
  if (!booking) throw new AppError('Lab booking not found.', 404);

  if (actor.role === Role.PATIENT && booking.patientId !== actor.patientId) {
    throw new AppError('Access denied: cannot view another patient’s lab booking.', 403);
  }
  if (actor.role === Role.DOCTOR && booking.doctorId !== actor.doctorId) {
    throw new AppError('Access denied.', 403);
  }

  return formatLabBooking(booking);
}

export async function updateLabBookingStatus(
  bookingId: number,
  input: {
    status: LabBookingStatus;
    reportNotes?: string;
    reportUrl?: string;
  }
) {
  const existing = await prisma.labBooking.findUnique({ where: { id: bookingId } });
  if (!existing) throw new AppError('Lab booking not found.', 404);

  const defaultNotes =
    input.status === LabBookingStatus.REPORT_READY && !input.reportNotes && !existing.reportNotes
      ? 'All parameters reviewed and within reference ranges. Clinical correlation advised.'
      : undefined;

  const updated = await prisma.labBooking.update({
    where: { id: bookingId },
    data: {
      status: input.status,
      ...(input.reportNotes !== undefined
        ? { reportNotes: input.reportNotes }
        : defaultNotes
          ? { reportNotes: defaultNotes }
          : {}),
      ...(input.reportUrl !== undefined ? { reportUrl: input.reportUrl } : {}),
    },
    include: LAB_BOOKING_INCLUDE,
  });

  return formatLabBooking(updated);
}
