import { AppointmentStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination';
import {
  formatDbDate,
  generateDoctorSlotsForDate,
  getLocalTodayString,
  isSlotInPast,
  parseDateOnly,
} from '../utils/slots';

const APPOINTMENT_INCLUDE = {
  doctor: {
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  },
  patient: {
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  },
  prescription: {
    include: {
      items: {
        include: { medicine: true },
      },
    },
  },
  review: true,
} satisfies Prisma.AppointmentInclude;

type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: typeof APPOINTMENT_INCLUDE;
}>;

export function formatAppointment(a: AppointmentWithRelations) {
  return {
    id: a.id,
    patientId: a.patientId,
    doctorId: a.doctorId,
    appointmentDate: formatDbDate(a.appointmentDate),
    slotTime: a.slotTime,
    reason: a.reason,
    status: a.status,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    doctor: {
      id: a.doctor.id,
      name: a.doctor.user.name,
      email: a.doctor.user.email,
      phone: a.doctor.user.phone,
      specialization: a.doctor.specialization,
      qualifications: a.doctor.qualifications,
      consultationFee: Number(a.doctor.consultationFee),
      isAvailable: a.doctor.isAvailable,
    },
    patient: {
      id: a.patient.id,
      name: a.patient.user.name,
      email: a.patient.user.email,
      phone: a.patient.user.phone,
      age: a.patient.age,
      gender: a.patient.gender,
      bloodGroup: a.patient.bloodGroup,
      allergies: a.patient.allergies,
    },
    prescriptionId: a.prescription?.id ?? null,
    hasPrescription: Boolean(a.prescription),
    hasReview: Boolean(a.review),
  };
}

async function validateSlotForDoctor(
  doctorId: number,
  dateStr: string,
  slotTime: string
) {
  const dateObj = parseDateOnly(dateStr);
  if (!dateObj) {
    throw new AppError('Invalid date/slot: date must be YYYY-MM-DD.', 400);
  }

  if (isSlotInPast(dateStr, slotTime)) {
    throw new AppError('Invalid date/slot: cannot book a past date or time slot.', 400);
  }

  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { user: { select: { isActive: true, name: true } } },
  });

  if (!doctor || !doctor.isAvailable || !doctor.user.isActive) {
    throw new AppError('Selected doctor is unavailable or deactivated.', 404);
  }

  const allowedSlots = generateDoctorSlotsForDate(doctor.timings, dateStr);
  if (!allowedSlots.includes(slotTime)) {
    throw new AppError(
      'Invalid date/slot: selected slot is outside the doctor’s working hours or on a weekly off.',
      400
    );
  }

  return { doctor, dateObj };
}

export async function bookAppointment(input: {
  patientId: number;
  doctorId: number;
  appointmentDate: string;
  slotTime: string;
  reason: string;
}) {
  const { dateObj } = await validateSlotForDoctor(
    input.doctorId,
    input.appointmentDate,
    input.slotTime
  );

  try {
    const created = await prisma.$transaction(async (tx) => {
      // R1: Check doctor + date + slot availability
      const doctorConflict = await tx.appointment.findFirst({
        where: {
          doctorId: input.doctorId,
          appointmentDate: dateObj,
          slotTime: input.slotTime,
          status: { not: AppointmentStatus.CANCELLED },
        },
      });
      if (doctorConflict) {
        throw new AppError('Slot already booked. Please pick another time slot.', 409);
      }

      // R3: Check patient overlapping slot with any doctor
      const patientConflict = await tx.appointment.findFirst({
        where: {
          patientId: input.patientId,
          appointmentDate: dateObj,
          slotTime: input.slotTime,
          status: { not: AppointmentStatus.CANCELLED },
        },
      });
      if (patientConflict) {
        throw new AppError(
          'You already have an active appointment at this date and time.',
          409
        );
      }

      return tx.appointment.create({
        data: {
          patientId: input.patientId,
          doctorId: input.doctorId,
          appointmentDate: dateObj,
          slotTime: input.slotTime,
          reason: input.reason,
          status: AppointmentStatus.CONFIRMED,
        },
        include: APPOINTMENT_INCLUDE,
      });
    });

    return formatAppointment(created);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('Slot already booked. Please pick another time slot.', 409);
    }
    throw err;
  }
}

export async function listAppointments(
  actor: { role: Role; patientId?: number; doctorId?: number },
  query: Record<string, unknown>
) {
  const pagination = parsePagination(query, 10, 50);
  const status = typeof query.status === 'string' ? query.status.trim().toUpperCase() : '';
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const scope = typeof query.scope === 'string' ? query.scope.trim().toLowerCase() : ''; // upcoming | past | today
  const dateParam = typeof query.date === 'string' ? query.date.trim() : '';

  const where: Prisma.AppointmentWhereInput = {};

  // R6: Strict backend scoping
  if (actor.role === Role.PATIENT) {
    if (!actor.patientId) throw new AppError('Patient profile not found.', 404);
    where.patientId = actor.patientId;
  } else if (actor.role === Role.DOCTOR) {
    if (!actor.doctorId) throw new AppError('Doctor profile not found.', 404);
    where.doctorId = actor.doctorId;
  } else if (actor.role === Role.ADMIN) {
    if (query.doctorId) where.doctorId = Number(query.doctorId);
    if (query.patientId) where.patientId = Number(query.patientId);
  } else {
    throw new AppError('Access denied.', 403);
  }

  if (
    status &&
    ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(status)
  ) {
    where.status = status as AppointmentStatus;
  }

  const todayStr = getLocalTodayString();
  const todayObj = parseDateOnly(todayStr)!;

  if (query.today === 'true' || scope === 'today') {
    where.appointmentDate = todayObj;
  } else if (dateParam) {
    const parsed = parseDateOnly(dateParam);
    if (!parsed) throw new AppError('Invalid date filter.', 400);
    where.appointmentDate = parsed;
  } else if (scope === 'upcoming') {
    where.appointmentDate = { gte: todayObj };
    if (!where.status) where.status = AppointmentStatus.CONFIRMED;
  } else if (scope === 'past') {
    where.OR = [
      { appointmentDate: { lt: todayObj } },
      { status: { in: [AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] } },
    ];
  }

  if (search) {
    const searchConditions: Prisma.AppointmentWhereInput[] = [
      { reason: { contains: search, mode: 'insensitive' } },
      { doctor: { user: { name: { contains: search, mode: 'insensitive' } } } },
      { doctor: { specialization: { contains: search, mode: 'insensitive' } } },
      { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
    ];
    if (where.OR) {
      where.AND = [{ OR: where.OR }, { OR: searchConditions }];
      delete where.OR;
    } else {
      where.OR = searchConditions;
    }
  }

  const orderBy: Prisma.AppointmentOrderByWithRelationInput[] =
    query.today === 'true' || scope === 'today'
      ? [{ slotTime: 'asc' }]
      : scope === 'upcoming'
        ? [{ appointmentDate: 'asc' }, { slotTime: 'asc' }]
        : [{ appointmentDate: 'desc' }, { slotTime: 'desc' }];

  const [total, rows] = await Promise.all([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      orderBy,
      skip: pagination.skip,
      take: pagination.limit,
      include: APPOINTMENT_INCLUDE,
    }),
  ]);

  return formatPaginatedResponse(rows.map(formatAppointment), total, pagination);
}

export async function getAppointmentById(
  appointmentId: number,
  actor: { role: Role; patientId?: number; doctorId?: number }
) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: APPOINTMENT_INCLUDE,
  });

  if (!appt) {
    throw new AppError('Appointment not found.', 404);
  }

  if (actor.role === Role.PATIENT && appt.patientId !== actor.patientId) {
    throw new AppError('Access denied: cannot view another patient’s appointment.', 403);
  }
  if (actor.role === Role.DOCTOR && appt.doctorId !== actor.doctorId) {
    throw new AppError('Access denied: appointment belongs to another doctor.', 403);
  }

  return formatAppointment(appt);
}

export async function cancelAppointment(
  appointmentId: number,
  actor: { role: Role; patientId?: number }
) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
  });
  if (!appt) {
    throw new AppError('Appointment not found.', 404);
  }

  if (actor.role === Role.PATIENT && appt.patientId !== actor.patientId) {
    throw new AppError('Access denied: you can only cancel your own appointments.', 403);
  }

  if (appt.status === AppointmentStatus.COMPLETED) {
    throw new AppError('Cannot cancel a completed appointment.', 400);
  }
  if (appt.status === AppointmentStatus.CANCELLED) {
    throw new AppError('Appointment is already cancelled.', 400);
  }
  if (appt.status === AppointmentStatus.NO_SHOW) {
    throw new AppError('Cannot cancel an appointment marked as NO_SHOW.', 400);
  }

  const updated = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: AppointmentStatus.CANCELLED },
    include: APPOINTMENT_INCLUDE,
  });

  return formatAppointment(updated);
}

export async function rescheduleAppointment(
  appointmentId: number,
  actor: { role: Role; patientId?: number },
  input: { appointmentDate: string; slotTime: string }
) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
  });
  if (!appt) {
    throw new AppError('Appointment not found.', 404);
  }

  if (actor.role === Role.PATIENT && appt.patientId !== actor.patientId) {
    throw new AppError('Access denied: you can only reschedule your own appointments.', 403);
  }

  if (appt.status !== AppointmentStatus.CONFIRMED) {
    throw new AppError(
      `Cannot reschedule an appointment with status ${appt.status}.`,
      400
    );
  }

  const { dateObj } = await validateSlotForDoctor(
    appt.doctorId,
    input.appointmentDate,
    input.slotTime
  );

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const doctorConflict = await tx.appointment.findFirst({
        where: {
          id: { not: appointmentId },
          doctorId: appt.doctorId,
          appointmentDate: dateObj,
          slotTime: input.slotTime,
          status: { not: AppointmentStatus.CANCELLED },
        },
      });
      if (doctorConflict) {
        throw new AppError('Slot already booked. Please pick another time slot.', 409);
      }

      const patientConflict = await tx.appointment.findFirst({
        where: {
          id: { not: appointmentId },
          patientId: appt.patientId,
          appointmentDate: dateObj,
          slotTime: input.slotTime,
          status: { not: AppointmentStatus.CANCELLED },
        },
      });
      if (patientConflict) {
        throw new AppError(
          'You already have an active appointment at this date and time.',
          409
        );
      }

      return tx.appointment.update({
        where: { id: appointmentId },
        data: {
          appointmentDate: dateObj,
          slotTime: input.slotTime,
        },
        include: APPOINTMENT_INCLUDE,
      });
    });

    return formatAppointment(updated);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('Slot already booked. Please pick another time slot.', 409);
    }
    throw err;
  }
}

export async function updateAppointmentStatus(
  appointmentId: number,
  actor: { role: Role; doctorId?: number },
  status: 'COMPLETED' | 'NO_SHOW'
) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
  });
  if (!appt) {
    throw new AppError('Appointment not found.', 404);
  }

  if (actor.role === Role.DOCTOR && appt.doctorId !== actor.doctorId) {
    throw new AppError('Access denied: appointment belongs to another doctor.', 403);
  }

  if (appt.status === AppointmentStatus.CANCELLED) {
    throw new AppError('Cannot update status of a cancelled appointment.', 400);
  }

  const updated = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status },
    include: APPOINTMENT_INCLUDE,
  });

  return formatAppointment(updated);
}
