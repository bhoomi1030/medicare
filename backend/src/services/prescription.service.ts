import { AppointmentStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination';
import { formatDbDate } from '../utils/slots';

const PRESCRIPTION_INCLUDE = {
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
  appointment: {
    select: {
      id: true,
      appointmentDate: true,
      slotTime: true,
      reason: true,
      status: true,
    },
  },
  items: {
    include: {
      medicine: true,
    },
  },
} satisfies Prisma.PrescriptionInclude;

type PrescriptionWithRelations = Prisma.PrescriptionGetPayload<{
  include: typeof PRESCRIPTION_INCLUDE;
}>;

export function formatPrescription(rx: PrescriptionWithRelations) {
  return {
    id: rx.id,
    appointmentId: rx.appointmentId,
    doctorId: rx.doctorId,
    patientId: rx.patientId,
    notes: rx.notes,
    createdAt: rx.createdAt,
    updatedAt: rx.updatedAt,
    appointment: {
      id: rx.appointment.id,
      appointmentDate: formatDbDate(rx.appointment.appointmentDate),
      slotTime: rx.appointment.slotTime,
      reason: rx.appointment.reason,
      status: rx.appointment.status,
    },
    doctor: {
      id: rx.doctor.id,
      name: rx.doctor.user.name,
      specialization: rx.doctor.specialization,
      qualifications: rx.doctor.qualifications,
      phone: rx.doctor.user.phone,
    },
    patient: {
      id: rx.patient.id,
      name: rx.patient.user.name,
      age: rx.patient.age,
      gender: rx.patient.gender,
      bloodGroup: rx.patient.bloodGroup,
      phone: rx.patient.user.phone,
      allergies: rx.patient.allergies,
    },
    items: rx.items.map((item) => ({
      id: item.id,
      medicineId: item.medicineId,
      dose: item.dose,
      frequency: item.frequency,
      duration: item.duration,
      quantity: item.quantity,
      instructions: item.instructions,
      medicine: {
        id: item.medicine.id,
        name: item.medicine.name,
        category: item.medicine.category,
        price: Number(item.medicine.price),
        stock: item.medicine.stock,
        expiryDate: formatDbDate(item.medicine.expiryDate),
        isActive: item.medicine.isActive,
      },
    })),
  };
}

export async function createPrescription(
  actor: { role: Role; doctorId?: number },
  input: {
    appointmentId: number;
    notes: string;
    items: Array<{
      medicineId: number;
      dose: string;
      frequency: string;
      duration: string;
      quantity: number;
      instructions?: string;
    }>;
  }
) {
  const appt = await prisma.appointment.findUnique({
    where: { id: input.appointmentId },
    include: { prescription: true },
  });

  if (!appt) {
    throw new AppError('Appointment not found.', 404);
  }

  // R5: Ownership check
  if (actor.role === Role.DOCTOR && appt.doctorId !== actor.doctorId) {
    throw new AppError(
      'Access denied: you can only create prescriptions for your own appointments.',
      403
    );
  }

  if (appt.status === AppointmentStatus.CANCELLED || appt.status === AppointmentStatus.NO_SHOW) {
    throw new AppError(
      `Cannot create a prescription for a ${appt.status} appointment.`,
      400
    );
  }

  if (appt.prescription) {
    throw new AppError(
      'A prescription already exists for this appointment. Edit the existing prescription instead.',
      409
    );
  }

  const medIds = Array.from(new Set(input.items.map((i) => i.medicineId)));
  const medicines = await prisma.medicine.findMany({
    where: { id: { in: medIds }, isActive: true },
  });

  if (medicines.length !== medIds.length) {
    throw new AppError('One or more selected medicines are invalid or inactive.', 400);
  }

  const created = await prisma.$transaction(async (tx) => {
    const rx = await tx.prescription.create({
      data: {
        appointmentId: appt.id,
        doctorId: appt.doctorId,
        patientId: appt.patientId,
        notes: input.notes,
        items: {
          create: input.items.map((item) => ({
            medicineId: item.medicineId,
            dose: item.dose,
            frequency: item.frequency,
            duration: item.duration,
            quantity: item.quantity,
            instructions: item.instructions || null,
          })),
        },
      },
      include: PRESCRIPTION_INCLUDE,
    });

    // If appointment was still CONFIRMED when doctor writes Rx, auto-mark COMPLETED
    if (appt.status === AppointmentStatus.CONFIRMED) {
      await tx.appointment.update({
        where: { id: appt.id },
        data: { status: AppointmentStatus.COMPLETED },
      });
    }

    return rx;
  });

  return formatPrescription(created);
}

export async function updatePrescription(
  prescriptionId: number,
  actor: { role: Role; doctorId?: number },
  input: {
    notes: string;
    items: Array<{
      medicineId: number;
      dose: string;
      frequency: string;
      duration: string;
      quantity: number;
      instructions?: string;
    }>;
  }
) {
  const existing = await prisma.prescription.findUnique({
    where: { id: prescriptionId },
  });
  if (!existing) {
    throw new AppError('Prescription not found.', 404);
  }

  if (actor.role === Role.DOCTOR && existing.doctorId !== actor.doctorId) {
    throw new AppError('Access denied: you can only edit prescriptions you created.', 403);
  }

  const medIds = Array.from(new Set(input.items.map((i) => i.medicineId)));
  const medicines = await prisma.medicine.findMany({
    where: { id: { in: medIds } },
  });
  if (medicines.length !== medIds.length) {
    throw new AppError('One or more selected medicines do not exist.', 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.prescriptionItem.deleteMany({
      where: { prescriptionId },
    });

    return tx.prescription.update({
      where: { id: prescriptionId },
      data: {
        notes: input.notes,
        items: {
          create: input.items.map((item) => ({
            medicineId: item.medicineId,
            dose: item.dose,
            frequency: item.frequency,
            duration: item.duration,
            quantity: item.quantity,
            instructions: item.instructions || null,
          })),
        },
      },
      include: PRESCRIPTION_INCLUDE,
    });
  });

  return formatPrescription(updated);
}

export async function listPrescriptions(
  actor: { role: Role; patientId?: number; doctorId?: number },
  query: Record<string, unknown>
) {
  const pagination = parsePagination(query, 10, 50);
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const where: Prisma.PrescriptionWhereInput = {};

  if (actor.role === Role.PATIENT) {
    if (!actor.patientId) throw new AppError('Patient profile not found.', 404);
    where.patientId = actor.patientId;
  } else if (actor.role === Role.DOCTOR) {
    if (!actor.doctorId) throw new AppError('Doctor profile not found.', 404);
    where.doctorId = actor.doctorId;
  } else if (actor.role !== Role.PHARMACIST && actor.role !== Role.ADMIN) {
    throw new AppError('Access denied.', 403);
  }

  if (search) {
    where.OR = [
      { notes: { contains: search, mode: 'insensitive' } },
      { doctor: { user: { name: { contains: search, mode: 'insensitive' } } } },
      { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
      {
        items: {
          some: { medicine: { name: { contains: search, mode: 'insensitive' } } },
        },
      },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.prescription.count({ where }),
    prisma.prescription.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: PRESCRIPTION_INCLUDE,
    }),
  ]);

  return formatPaginatedResponse(rows.map(formatPrescription), total, pagination);
}

export async function getPrescriptionById(
  prescriptionId: number,
  actor: { role: Role; patientId?: number; doctorId?: number }
) {
  const rx = await prisma.prescription.findUnique({
    where: { id: prescriptionId },
    include: PRESCRIPTION_INCLUDE,
  });

  if (!rx) {
    throw new AppError('Prescription not found.', 404);
  }

  // R6: Strict scoping
  if (actor.role === Role.PATIENT && rx.patientId !== actor.patientId) {
    throw new AppError('Access denied: cannot view another patient’s prescription.', 403);
  }
  if (actor.role === Role.DOCTOR && rx.doctorId !== actor.doctorId) {
    throw new AppError('Access denied: prescription belongs to another doctor.', 403);
  }

  return formatPrescription(rx);
}
