import { AppointmentStatus, LabBookingStatus, OrderStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { formatDbDate, getLocalTodayString, parseDateOnly } from '../utils/slots';
import { formatAppointment } from './appointment.service';
import { formatMedicine, formatOrder } from './pharmacy.service';

function addDaysStr(baseStr: string, offset: number): string {
  const d = parseDateOnly(baseStr)!;
  d.setUTCDate(d.getUTCDate() + offset);
  return formatDbDate(d);
}

export async function getPatientDashboard(patientId: number) {
  const todayStr = getLocalTodayString();
  const todayObj = parseDateOnly(todayStr)!;
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [
    upcomingCount,
    prescriptionsCount,
    labReportsReadyCount,
    monthOrders,
    nextAppointmentRow,
    recentAppointments,
    pendingLabCount,
  ] = await Promise.all([
    prisma.appointment.count({
      where: {
        patientId,
        appointmentDate: { gte: todayObj },
        status: AppointmentStatus.CONFIRMED,
      },
    }),
    prisma.prescription.count({ where: { patientId } }),
    prisma.labBooking.count({
      where: { patientId, status: LabBookingStatus.REPORT_READY },
    }),
    prisma.order.aggregate({
      where: {
        patientId,
        status: { not: OrderStatus.CANCELLED },
        createdAt: { gte: monthStart },
      },
      _sum: { totalAmount: true },
    }),
    prisma.appointment.findFirst({
      where: {
        patientId,
        appointmentDate: { gte: todayObj },
        status: AppointmentStatus.CONFIRMED,
      },
      orderBy: [{ appointmentDate: 'asc' }, { slotTime: 'asc' }],
      include: {
        doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        prescription: { include: { items: { include: { medicine: true } } } },
        review: true,
      },
    }),
    prisma.appointment.findMany({
      where: { patientId },
      orderBy: [{ appointmentDate: 'desc' }, { slotTime: 'desc' }],
      take: 6,
      include: {
        doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        prescription: { include: { items: { include: { medicine: true } } } },
        review: true,
      },
    }),
    prisma.labBooking.count({
      where: {
        patientId,
        status: { in: [LabBookingStatus.BOOKED, LabBookingStatus.SAMPLE_COLLECTED] },
      },
    }),
  ]);

  return {
    kpis: {
      upcomingAppointments: upcomingCount,
      activePrescriptions: prescriptionsCount,
      labReportsReady: labReportsReadyCount,
      monthlyMedicineSpend: Number(monthOrders._sum.totalAmount || 0),
    },
    notificationsCount: upcomingCount + labReportsReadyCount + pendingLabCount,
    nextAppointment: nextAppointmentRow ? formatAppointment(nextAppointmentRow) : null,
    recentVisits: recentAppointments.map(formatAppointment),
  };
}

export async function getDoctorDashboard(doctorId: number) {
  const todayStr = getLocalTodayString();
  const todayObj = parseDateOnly(todayStr)!;

  const [doctor, todayQueue, upcomingCount, completedCount, totalPatientsGroup, prescriptionsCount] =
    await Promise.all([
      prisma.doctor.findUnique({
        where: { id: doctorId },
        include: { user: { select: { name: true, email: true, phone: true } } },
      }),
      prisma.appointment.findMany({
        where: {
          doctorId,
          appointmentDate: todayObj,
          status: { not: AppointmentStatus.CANCELLED },
        },
        orderBy: { slotTime: 'asc' },
        include: {
          doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
          patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
          prescription: { include: { items: { include: { medicine: true } } } },
          review: true,
        },
      }),
      prisma.appointment.count({
        where: {
          doctorId,
          appointmentDate: { gte: todayObj },
          status: AppointmentStatus.CONFIRMED,
        },
      }),
      prisma.appointment.count({
        where: { doctorId, status: AppointmentStatus.COMPLETED },
      }),
      prisma.appointment.findMany({
        where: { doctorId },
        select: { patientId: true },
        distinct: ['patientId'],
      }),
      prisma.prescription.count({ where: { doctorId } }),
    ]);

  return {
    doctor: doctor
      ? {
          id: doctor.id,
          name: doctor.user.name,
          specialization: doctor.specialization,
          qualifications: doctor.qualifications,
          experienceYears: doctor.experienceYears,
          consultationFee: Number(doctor.consultationFee),
          rating: Number(doctor.rating),
          timings: doctor.timings,
          isAvailable: doctor.isAvailable,
        }
      : null,
    kpis: {
      todayAppointments: todayQueue.length,
      upcomingAppointments: upcomingCount,
      completedAppointments: completedCount,
      totalPatients: totalPatientsGroup.length,
      prescriptionsWritten: prescriptionsCount,
    },
    todayQueue: todayQueue.map(formatAppointment),
  };
}

export async function getPharmacistDashboard() {
  const todayObj = parseDateOnly(getLocalTodayString())!;

  const [
    totalActiveMedicines,
    lowStockList,
    expiredCount,
    outOfStockCount,
    pendingOrdersCount,
    deliveredOrdersCount,
    recentOrders,
  ] = await Promise.all([
    prisma.medicine.count({ where: { isActive: true } }),
    prisma.medicine.findMany({
      where: { isActive: true, stock: { lt: 10 } },
      orderBy: { stock: 'asc' },
      take: 10,
    }),
    prisma.medicine.count({
      where: { isActive: true, expiryDate: { lt: todayObj } },
    }),
    prisma.medicine.count({
      where: { isActive: true, stock: 0 },
    }),
    prisma.order.count({ where: { status: OrderStatus.PENDING } }),
    prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        items: { include: { medicine: true } },
      },
    }),
  ]);

  return {
    kpis: {
      totalActiveMedicines,
      lowStockCount: lowStockList.length,
      outOfStockCount,
      expiredCount,
      pendingOrders: pendingOrdersCount,
      deliveredOrders: deliveredOrdersCount,
    },
    lowStockMedicines: lowStockList.map(formatMedicine),
    recentOrders: recentOrders.map(formatOrder),
  };
}

export async function getAdminDashboard() {
  const todayStr = getLocalTodayString();
  const todayObj = parseDateOnly(todayStr)!;
  const sevenDaysAgoStr = addDaysStr(todayStr, -6);
  const sevenDaysAgoObj = parseDateOnly(sevenDaysAgoStr)!;

  const [
    totalPatients,
    totalDoctors,
    todayAppointments,
    completedAppointments,
    activeOrders,
    last7DaysAppointments,
    allAppointmentsWithDept,
    latestAppointments,
    lowStockMedicines,
    recentRegistrations,
  ] = await Promise.all([
    prisma.patient.count(),
    prisma.doctor.count({ where: { isAvailable: true, user: { isActive: true } } }),
    prisma.appointment.count({
      where: {
        appointmentDate: todayObj,
        status: { not: AppointmentStatus.CANCELLED },
      },
    }),
    prisma.appointment.findMany({
      where: { status: AppointmentStatus.COMPLETED },
      include: { doctor: { select: { consultationFee: true } } },
    }),
    prisma.order.findMany({
      where: { status: { not: OrderStatus.CANCELLED } },
      select: { totalAmount: true, createdAt: true },
    }),
    prisma.appointment.findMany({
      where: {
        appointmentDate: { gte: sevenDaysAgoObj, lte: todayObj },
      },
      include: { doctor: { select: { consultationFee: true } } },
    }),
    prisma.appointment.findMany({
      select: {
        patientId: true,
        doctor: { select: { specialization: true } },
      },
    }),
    prisma.appointment.findMany({
      orderBy: [{ createdAt: 'desc' }],
      take: 8,
      include: {
        doctor: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        patient: { include: { user: { select: { id: true, name: true, email: true, phone: true } } } },
        prescription: { include: { items: { include: { medicine: true } } } },
        review: true,
      },
    }),
    prisma.medicine.findMany({
      where: { isActive: true, stock: { lt: 10 } },
      orderBy: { stock: 'asc' },
      take: 8,
    }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    }),
  ]);

  const consultationRevenue = completedAppointments.reduce(
    (sum, a) => sum + Number(a.doctor.consultationFee),
    0
  );
  const pharmacyRevenue = activeOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount),
    0
  );
  const totalRevenue = Number((consultationRevenue + pharmacyRevenue).toFixed(2));

  // Build 7-day appointments & revenue trend series
  const dayBuckets: Array<{
    date: string;
    label: string;
    appointments: number;
    completed: number;
    revenue: number;
  }> = [];

  for (let i = -6; i <= 0; i++) {
    const dStr = addDaysStr(todayStr, i);
    const dt = parseDateOnly(dStr)!;
    const dayLabel = dt.toLocaleDateString('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    });

    const apptsOnDay = last7DaysAppointments.filter(
      (a) => formatDbDate(a.appointmentDate) === dStr
    );
    const completedOnDay = apptsOnDay.filter(
      (a) => a.status === AppointmentStatus.COMPLETED
    );
    const consultRev = completedOnDay.reduce(
      (sum, a) => sum + Number(a.doctor.consultationFee),
      0
    );
    const orderRev = activeOrders
      .filter((o) => getLocalTodayString(o.createdAt) === dStr)
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    dayBuckets.push({
      date: dStr,
      label: dayLabel,
      appointments: apptsOnDay.length,
      completed: completedOnDay.length,
      revenue: Number((consultRev + orderRev).toFixed(2)),
    });
  }

  // Patients / visits by department
  const deptMap = new Map<string, Set<number>>();
  for (const row of allAppointmentsWithDept) {
    const spec = row.doctor.specialization;
    if (!deptMap.has(spec)) deptMap.set(spec, new Set());
    deptMap.get(spec)!.add(row.patientId);
  }
  const patientsByDepartment = Array.from(deptMap.entries())
    .map(([department, patientSet]) => ({
      department,
      count: patientSet.size,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    kpis: {
      totalPatients,
      totalDoctors,
      todayAppointments,
      totalRevenue,
      consultationRevenue: Number(consultationRevenue.toFixed(2)),
      pharmacyRevenue: Number(pharmacyRevenue.toFixed(2)),
    },
    appointmentsLast7Days: dayBuckets.map((d) => ({
      date: d.date,
      day: d.label,
      appointments: d.appointments,
      completed: d.completed,
    })),
    revenueTrend: dayBuckets.map((d) => ({
      date: d.date,
      day: d.label,
      revenue: d.revenue,
    })),
    patientsByDepartment,
    latestAppointments: latestAppointments.map(formatAppointment),
    lowStockMedicines: lowStockMedicines.map(formatMedicine),
    recentRegistrations,
  };
}
