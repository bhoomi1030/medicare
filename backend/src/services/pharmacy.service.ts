import { OrderStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatPaginatedResponse, parsePagination } from '../utils/pagination';
import { formatDbDate, getLocalTodayString, parseDateOnly } from '../utils/slots';

const ORDER_INCLUDE = {
  patient: {
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  },
  items: {
    include: {
      medicine: true,
    },
  },
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

export function formatMedicine(m: {
  id: number;
  name: string;
  category: string;
  description: string;
  price: Prisma.Decimal;
  stock: number;
  expiryDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  const expiryStr = formatDbDate(m.expiryDate);
  const todayStr = getLocalTodayString();
  const isExpired = expiryStr < todayStr;
  const isLowStock = m.stock > 0 && m.stock < 10;
  const isOutOfStock = m.stock === 0;

  return {
    id: m.id,
    name: m.name,
    category: m.category,
    description: m.description,
    price: Number(m.price),
    stock: m.stock,
    expiryDate: expiryStr,
    isActive: m.isActive,
    isExpired,
    isLowStock,
    isOutOfStock,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

export function formatOrder(o: OrderWithRelations) {
  return {
    id: o.id,
    patientId: o.patientId,
    prescriptionId: o.prescriptionId,
    totalAmount: Number(o.totalAmount),
    status: o.status,
    shippingAddress: o.shippingAddress,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    patient: {
      id: o.patient.id,
      name: o.patient.user.name,
      email: o.patient.user.email,
      phone: o.patient.user.phone,
    },
    items: o.items.map((item) => ({
      id: item.id,
      medicineId: item.medicineId,
      medicineName: item.medicine.name,
      category: item.medicine.category,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      lineTotal: Number((Number(item.unitPrice) * item.quantity).toFixed(2)),
    })),
  };
}

export async function listMedicines(
  actorRole: Role,
  query: Record<string, unknown>
) {
  const pagination = parsePagination(query, 10, 100);
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const category = typeof query.category === 'string' ? query.category.trim() : '';
  const lowStock = query.lowStock === 'true';
  const expired = query.expired === 'true';
  const includeInactive =
    (actorRole === Role.PHARMACIST || actorRole === Role.ADMIN) &&
    query.includeInactive === 'true';

  const where: Prisma.MedicineWhereInput = {};
  if (!includeInactive) {
    where.isActive = true;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { category: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (category && category.toLowerCase() !== 'all') {
    where.category = { equals: category, mode: 'insensitive' };
  }

  if (lowStock) {
    where.stock = { lt: 10 };
  }

  if (expired) {
    const todayObj = parseDateOnly(getLocalTodayString())!;
    where.expiryDate = { lt: todayObj };
  }

  const [total, rows] = await Promise.all([
    prisma.medicine.count({ where }),
    prisma.medicine.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      skip: pagination.skip,
      take: pagination.limit,
    }),
  ]);

  return formatPaginatedResponse(rows.map(formatMedicine), total, pagination);
}

export async function listMedicineCategories() {
  const rows = await prisma.medicine.findMany({
    where: { isActive: true },
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  });
  return rows.map((r) => r.category);
}

export async function createMedicine(input: {
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  expiryDate: string;
  isActive?: boolean;
}) {
  const expiry = parseDateOnly(input.expiryDate);
  if (!expiry) throw new AppError('Invalid expiry date format.', 400);

  const created = await prisma.medicine.create({
    data: {
      name: input.name,
      category: input.category,
      description: input.description,
      price: input.price,
      stock: input.stock,
      expiryDate: expiry,
      isActive: input.isActive ?? true,
    },
  });

  return formatMedicine(created);
}

export async function updateMedicine(
  medicineId: number,
  input: {
    name: string;
    category: string;
    description: string;
    price: number;
    stock: number;
    expiryDate: string;
    isActive?: boolean;
  }
) {
  const expiry = parseDateOnly(input.expiryDate);
  if (!expiry) throw new AppError('Invalid expiry date format.', 400);

  const existing = await prisma.medicine.findUnique({ where: { id: medicineId } });
  if (!existing) throw new AppError('Medicine not found.', 404);

  const updated = await prisma.medicine.update({
    where: { id: medicineId },
    data: {
      name: input.name,
      category: input.category,
      description: input.description,
      price: input.price,
      stock: input.stock,
      expiryDate: expiry,
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return formatMedicine(updated);
}

export async function updateMedicineStock(medicineId: number, stock: number) {
  if (stock < 0) throw new AppError('Stock cannot be negative.', 400);
  const existing = await prisma.medicine.findUnique({ where: { id: medicineId } });
  if (!existing) throw new AppError('Medicine not found.', 404);

  const updated = await prisma.medicine.update({
    where: { id: medicineId },
    data: { stock },
  });
  return formatMedicine(updated);
}

export async function toggleMedicineActive(medicineId: number) {
  const existing = await prisma.medicine.findUnique({ where: { id: medicineId } });
  if (!existing) throw new AppError('Medicine not found.', 404);

  const updated = await prisma.medicine.update({
    where: { id: medicineId },
    data: { isActive: !existing.isActive },
  });
  return formatMedicine(updated);
}

export async function createOrder(
  patientId: number,
  input: {
    prescriptionId?: number;
    shippingAddress?: string;
    items: Array<{ medicineId: number; quantity: number }>;
  }
) {
  // Merge quantities if the same medicineId appears twice in the cart payload
  const consolidatedMap = new Map<number, number>();
  for (const item of input.items) {
    consolidatedMap.set(
      item.medicineId,
      (consolidatedMap.get(item.medicineId) || 0) + item.quantity
    );
  }
  const consolidatedItems = Array.from(consolidatedMap.entries()).map(
    ([medicineId, quantity]) => ({ medicineId, quantity })
  );

  const todayStr = getLocalTodayString();

  const order = await prisma.$transaction(async (tx) => {
    if (input.prescriptionId) {
      const rx = await tx.prescription.findUnique({
        where: { id: input.prescriptionId },
      });
      if (!rx) throw new AppError('Referenced prescription not found.', 404);
      if (rx.patientId !== patientId) {
        throw new AppError('Access denied: prescription belongs to another patient.', 403);
      }
    }

    let totalAmount = 0;
    const orderItemsData: Array<{
      medicineId: number;
      quantity: number;
      unitPrice: Prisma.Decimal;
    }> = [];

    for (const item of consolidatedItems) {
      const med = await tx.medicine.findUnique({
        where: { id: item.medicineId },
      });

      if (!med || !med.isActive) {
        throw new AppError(
          `Medicine ID ${item.medicineId} is not available for ordering.`,
          400
        );
      }

      // R8: Expired medicines cannot be ordered
      const expiryStr = formatDbDate(med.expiryDate);
      if (expiryStr < todayStr) {
        throw new AppError(
          `${med.name} is expired (expiry ${expiryStr}) and cannot be ordered.`,
          400
        );
      }

      // R4: Out-of-stock or insufficient stock check
      if (med.stock === 0) {
        throw new AppError(`${med.name} is currently out of stock.`, 400);
      }
      if (item.quantity > med.stock) {
        throw new AppError(
          `Only ${med.stock} units of ${med.name} left in stock.`,
          400
        );
      }

      // Atomic stock decrement with guard so stock can never go negative under concurrency
      const decrementResult = await tx.medicine.updateMany({
        where: {
          id: med.id,
          isActive: true,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (decrementResult.count !== 1) {
        const latest = await tx.medicine.findUnique({ where: { id: med.id } });
        throw new AppError(
          `Only ${latest?.stock ?? 0} units of ${med.name} left in stock.`,
          400
        );
      }

      const unitPrice = Number(med.price);
      totalAmount += unitPrice * item.quantity;
      orderItemsData.push({
        medicineId: med.id,
        quantity: item.quantity,
        unitPrice: med.price,
      });
    }

    return tx.order.create({
      data: {
        patientId,
        prescriptionId: input.prescriptionId ?? null,
        shippingAddress: input.shippingAddress ?? null,
        totalAmount: Number(totalAmount.toFixed(2)),
        status: OrderStatus.PENDING,
        items: {
          create: orderItemsData,
        },
      },
      include: ORDER_INCLUDE,
    });
  });

  return formatOrder(order);
}

export async function listOrders(
  actor: { role: Role; patientId?: number },
  query: Record<string, unknown>
) {
  const pagination = parsePagination(query, 10, 50);
  const status = typeof query.status === 'string' ? query.status.trim().toUpperCase() : '';
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const where: Prisma.OrderWhereInput = {};

  if (actor.role === Role.PATIENT) {
    if (!actor.patientId) throw new AppError('Patient profile not found.', 404);
    where.patientId = actor.patientId;
  } else if (actor.role !== Role.PHARMACIST && actor.role !== Role.ADMIN) {
    throw new AppError('Access denied.', 403);
  }

  if (status && ['PENDING', 'DELIVERED', 'CANCELLED'].includes(status)) {
    where.status = status as OrderStatus;
  }

  if (search) {
    const numericId = Number(search);
    where.OR = [
      ...(Number.isInteger(numericId) && numericId > 0 ? [{ id: numericId }] : []),
      { patient: { user: { name: { contains: search, mode: 'insensitive' } } } },
      {
        items: {
          some: { medicine: { name: { contains: search, mode: 'insensitive' } } },
        },
      },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: ORDER_INCLUDE,
    }),
  ]);

  return formatPaginatedResponse(rows.map(formatOrder), total, pagination);
}

export async function getOrderById(
  orderId: number,
  actor: { role: Role; patientId?: number }
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: ORDER_INCLUDE,
  });
  if (!order) throw new AppError('Order not found.', 404);

  if (actor.role === Role.PATIENT && order.patientId !== actor.patientId) {
    throw new AppError('Access denied: cannot view another patient’s order.', 403);
  }

  return formatOrder(order);
}

export async function updateOrderStatus(
  orderId: number,
  newStatus: OrderStatus
) {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status === newStatus) {
      return tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new AppError(
        `Cannot change status of an order that is already ${order.status}.`,
        400
      );
    }

    // Restore stock if pharmacist/admin cancels a pending order
    if (newStatus === OrderStatus.CANCELLED) {
      for (const item of order.items) {
        await tx.medicine.update({
          where: { id: item.medicineId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: newStatus },
      include: ORDER_INCLUDE,
    });
  });

  return formatOrder(updated);
}
