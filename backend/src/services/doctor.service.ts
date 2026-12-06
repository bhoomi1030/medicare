import { AppointmentStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination';
import {
  formatDbDate,
  generateDoctorSlotsForDate,
  getDayNameForDateString,
  getLocalTodayString,
  isSlotInPast,
  parseDateOnly,
} from '../utils/slots';

const SYMPTOM_SPECIALIZATION_MAP: Array<{ keywords: string[]; specialization: string }> = [
  {
    keywords: ['fever', 'cold', 'cough', 'flu', 'infection', 'weakness', 'diabetes', 'checkup'],
    specialization: 'General Physician',
  },
  {
    keywords: ['chest', 'heart', 'palpitation', 'cardiac', 'bp', 'hypertension'],
    specialization: 'Cardiologist',
  },
  {
    keywords: ['skin', 'rash', 'acne', 'eczema', 'hair', 'allergy', 'itch'],
    specialization: 'Dermatologist',
  },
  {
    keywords: ['child', 'baby', 'kid', 'pediatric', 'vaccination'],
    specialization: 'Pediatrician',
  },
  {
    keywords: ['bone', 'joint', 'knee', 'back', 'fracture', 'ortho', 'arthritis'],
    specialization: 'Orthopedic',
  },
  {
    keywords: ['headache', 'migraine', 'nerve', 'seizure', 'dizziness', 'neuro'],
    specialization: 'Neurologist',
  },
];

function inferSpecializationsFromSearch(search: string): string[] {
  const lower = search.toLowerCase();
  const matched = new Set<string>();
  for (const entry of SYMPTOM_SPECIALIZATION_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      matched.add(entry.specialization);
    }
  }
  return Array.from(matched);
}

function addDaysToDateStr(baseDateStr: string, offsetDays: number): string {
  const dt = parseDateOnly(baseDateStr)!;
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return formatDbDate(dt);
}

async function computeDoctorAvailableSlotsMap(
  doctorIds: number[],
  startDateStr: string,
  daysCount: number
) {
  if (doctorIds.length === 0) return new Map<string, Set<string>>();

  const startDate = parseDateOnly(startDateStr)!;
  const endDate = parseDateOnly(addDaysToDateStr(startDateStr, daysCount - 1))!;

  const activeBookings = await prisma.appointment.findMany({
    where: {
      doctorId: { in: doctorIds },
      appointmentDate: { gte: startDate, lte: endDate },
      status: { not: AppointmentStatus.CANCELLED },
    },
    select: {
      doctorId: true,
      appointmentDate: true,
      slotTime: true,
    },
  });

  const bookedMap = new Map<string, Set<string>>();
  for (const b of activeBookings) {
    const key = `${b.doctorId}:${formatDbDate(b.appointmentDate)}`;
    if (!bookedMap.has(key)) bookedMap.set(key, new Set());
    bookedMap.get(key)!.add(b.slotTime);
  }
  return bookedMap;
}

function findNextAvailableSlot(
  doctorId: number,
  timings: unknown,
  bookedMap: Map<string, Set<string>>,
  todayStr: string,
  daysToScan = 7
): { date: string; slotTime: string; label: string } | null {
  const tomorrowStr = addDaysToDateStr(todayStr, 1);

  for (let offset = 0; offset < daysToScan; offset++) {
    const dateStr = addDaysToDateStr(todayStr, offset);
    const allSlots = generateDoctorSlotsForDate(timings, dateStr);
    if (allSlots.length === 0) continue;

    const bookedSet = bookedMap.get(`${doctorId}:${dateStr}`) || new Set<string>();
    for (const slot of allSlots) {
      if (bookedSet.has(slot)) continue;
      if (isSlotInPast(dateStr, slot)) continue;

      const prefix =
        dateStr === todayStr ? 'Today' : dateStr === tomorrowStr ? 'Tomorrow' : dateStr;
      return {
        date: dateStr,
        slotTime: slot,
        label: `${prefix} ${slot}`,
      };
    }
  }
  return null;
}

export async function listDoctors(query: Record<string, unknown>) {
  const pagination = parsePagination(query, 10, 50);
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const specialization =
    typeof query.specialization === 'string' ? query.specialization.trim() : '';
  const minExperience = query.minExperience ? Number(query.minExperience) : undefined;
  const minRating = query.minRating ? Number(query.minRating) : undefined;
  const minFee = query.minFee ? Number(query.minFee) : undefined;
  const maxFee = query.maxFee ? Number(query.maxFee) : undefined;
  const availability =
    typeof query.availability === 'string' ? query.availability.trim().toLowerCase() : '';
  const sort = typeof query.sort === 'string' ? query.sort : 'rating';

  const where: Prisma.DoctorWhereInput = {
    isAvailable: true,
    user: { isActive: true },
  };

  if (specialization && specialization.toLowerCase() !== 'all') {
    where.specialization = { contains: specialization, mode: 'insensitive' };
  }

  if (Number.isFinite(minExperience)) {
    where.experienceYears = { gte: minExperience };
  }

  if (Number.isFinite(minRating)) {
    where.rating = { gte: minRating };
  }

  if (Number.isFinite(minFee) || Number.isFinite(maxFee)) {
    where.consultationFee = {
      ...(Number.isFinite(minFee) ? { gte: minFee } : {}),
      ...(Number.isFinite(maxFee) ? { lte: maxFee } : {}),
    };
  }

  if (search) {
    const symptomSpecs = inferSpecializationsFromSearch(search);
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { specialization: { contains: search, mode: 'insensitive' } },
      { qualifications: { contains: search, mode: 'insensitive' } },
      { bio: { contains: search, mode: 'insensitive' } },
      ...symptomSpecs.map((spec) => ({
        specialization: { contains: spec, mode: 'insensitive' as const },
      })),
    ];
  }

  let orderBy: Prisma.DoctorOrderByWithRelationInput = { rating: 'desc' };
  if (sort === 'fee_asc') {
    orderBy = { consultationFee: 'asc' };
  } else if (sort === 'experience') {
    orderBy = { experienceYears: 'desc' };
  }

  const allMatched = await prisma.doctor.findMany({
    where,
    orderBy,
    include: {
      user: {
        select: { id: true, name: true, email: true, phone: true, isActive: true },
      },
      _count: { select: { reviews: true } },
    },
  });

  const todayStr = getLocalTodayString();
  const tomorrowStr = addDaysToDateStr(todayStr, 1);
  const bookedMap = await computeDoctorAvailableSlotsMap(
    allMatched.map((d) => d.id),
    todayStr,
    7
  );

  const enriched = allMatched.map((doc) => {
    const nextSlot = findNextAvailableSlot(doc.id, doc.timings, bookedMap, todayStr, 7);
    const hasToday = (() => {
      const slots = generateDoctorSlotsForDate(doc.timings, todayStr);
      const booked = bookedMap.get(`${doc.id}:${todayStr}`) || new Set<string>();
      return slots.some((s) => !booked.has(s) && !isSlotInPast(todayStr, s));
    })();
    const hasTomorrow = (() => {
      const slots = generateDoctorSlotsForDate(doc.timings, tomorrowStr);
      const booked = bookedMap.get(`${doc.id}:${tomorrowStr}`) || new Set<string>();
      return slots.some((s) => !booked.has(s));
    })();

    return {
      id: doc.id,
      userId: doc.userId,
      name: doc.user.name,
      email: doc.user.email,
      phone: doc.user.phone,
      specialization: doc.specialization,
      qualifications: doc.qualifications,
      experienceYears: doc.experienceYears,
      consultationFee: Number(doc.consultationFee),
      rating: Number(doc.rating),
      reviewCount: doc._count.reviews,
      bio: doc.bio,
      timings: doc.timings,
      isAvailable: doc.isAvailable,
      nextAvailableSlot: nextSlot,
      availableToday: hasToday,
      availableTomorrow: hasTomorrow,
    };
  });

  const filtered = enriched.filter((doc) => {
    if (availability === 'today') return doc.availableToday;
    if (availability === 'tomorrow') return doc.availableTomorrow;
    return true;
  });

  const total = filtered.length;
  const paged = filtered.slice(pagination.skip, pagination.skip + pagination.limit);

  return formatPaginatedResponse(paged, total, pagination);
}

export async function listSpecializations() {
  const rows = await prisma.doctor.findMany({
    where: { isAvailable: true, user: { isActive: true } },
    select: { specialization: true },
    distinct: ['specialization'],
    orderBy: { specialization: 'asc' },
  });
  return rows.map((r) => r.specialization);
}

export async function getDoctorById(doctorId: number) {
  const doc = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: {
      user: {
        select: { id: true, name: true, email: true, phone: true, isActive: true },
      },
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: {
          patient: {
            include: {
              user: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!doc || !doc.isAvailable || !doc.user.isActive) {
    throw new AppError('Doctor not found or currently unavailable.', 404);
  }

  const todayStr = getLocalTodayString();
  const bookedMap = await computeDoctorAvailableSlotsMap([doc.id], todayStr, 7);
  const nextAvailableSlot = findNextAvailableSlot(doc.id, doc.timings, bookedMap, todayStr, 7);

  return {
    id: doc.id,
    userId: doc.userId,
    name: doc.user.name,
    email: doc.user.email,
    phone: doc.user.phone,
    specialization: doc.specialization,
    qualifications: doc.qualifications,
    experienceYears: doc.experienceYears,
    consultationFee: Number(doc.consultationFee),
    rating: Number(doc.rating),
    bio: doc.bio,
    timings: doc.timings,
    isAvailable: doc.isAvailable,
    nextAvailableSlot,
    reviews: doc.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      patientName: r.patient.user.name,
    })),
  };
}

export async function getDoctorLiveSlots(doctorId: number, dateStr: string) {
  const dateObj = parseDateOnly(dateStr);
  if (!dateObj) {
    throw new AppError('Invalid date format. Use YYYY-MM-DD.', 400);
  }

  const todayStr = getLocalTodayString();
  if (dateStr < todayStr) {
    throw new AppError('Invalid date/slot: cannot view or book past dates.', 400);
  }

  const doc = await prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { user: { select: { isActive: true, name: true } } },
  });

  if (!doc || !doc.isAvailable || !doc.user.isActive) {
    throw new AppError('Doctor not found or currently unavailable.', 404);
  }

  const dayName = getDayNameForDateString(dateStr);
  const allSlots = generateDoctorSlotsForDate(doc.timings, dateStr);
  if (allSlots.length === 0) {
    return {
      doctorId: doc.id,
      doctorName: doc.user.name,
      date: dateStr,
      dayName,
      workingDay: false,
      slots: [],
    };
  }

  const activeBookings = await prisma.appointment.findMany({
    where: {
      doctorId: doc.id,
      appointmentDate: dateObj,
      status: { not: AppointmentStatus.CANCELLED },
    },
    select: { slotTime: true },
  });

  const bookedSet = new Set(activeBookings.map((b) => b.slotTime));

  const slots = allSlots.map((time) => {
    if (bookedSet.has(time)) {
      return { time, available: false, reason: 'BOOKED' as const };
    }
    if (isSlotInPast(dateStr, time)) {
      return { time, available: false, reason: 'PAST' as const };
    }
    return { time, available: true, reason: 'AVAILABLE' as const };
  });

  return {
    doctorId: doc.id,
    doctorName: doc.user.name,
    date: dateStr,
    dayName,
    workingDay: true,
    slots,
  };
}

export async function addDoctorReview(
  doctorId: number,
  patientId: number,
  input: { appointmentId: number; rating: number; comment: string }
) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: input.appointmentId },
  });

  if (!appointment || appointment.doctorId !== doctorId || appointment.patientId !== patientId) {
    throw new AppError('You can only review your own completed appointment with this doctor.', 403);
  }

  if (appointment.status !== AppointmentStatus.COMPLETED) {
    throw new AppError('Only completed appointments can be reviewed.', 400);
  }

  const existing = await prisma.review.findUnique({
    where: { appointmentId: input.appointmentId },
  });
  if (existing) {
    throw new AppError('You have already reviewed this appointment.', 409);
  }

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        doctorId,
        patientId,
        appointmentId: input.appointmentId,
        rating: input.rating,
        comment: input.comment,
      },
      include: {
        patient: { include: { user: { select: { name: true } } } },
      },
    });

    const agg = await tx.review.aggregate({
      where: { doctorId },
      _avg: { rating: true },
    });

    await tx.doctor.update({
      where: { id: doctorId },
      data: {
        rating: Number((agg._avg.rating || input.rating).toFixed(2)),
      },
    });

    return created;
  });

  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    patientName: review.patient.user.name,
  };
}
