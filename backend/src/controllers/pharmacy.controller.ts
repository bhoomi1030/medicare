import { NextFunction, Response } from 'express';
import { Role } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';
import * as pharmacyService from '../services/pharmacy.service';
import { AppError } from '../utils/AppError';

export async function listMedicines(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const result = await pharmacyService.listMedicines(
      req.user.role,
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function listCategories(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const categories = await pharmacyService.listMedicineCategories();
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

export async function createMedicine(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const medicine = await pharmacyService.createMedicine(req.body);
    res.status(201).json({ medicine });
  } catch (err) {
    next(err);
  }
}

export async function updateMedicine(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid medicine ID.', 400);
    const medicine = await pharmacyService.updateMedicine(id, req.body);
    res.json({ medicine });
  } catch (err) {
    next(err);
  }
}

export async function updateStock(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid medicine ID.', 400);
    const medicine = await pharmacyService.updateMedicineStock(id, req.body.stock);
    res.json({ medicine });
  } catch (err) {
    next(err);
  }
}

export async function toggleMedicineActive(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid medicine ID.', 400);
    const medicine = await pharmacyService.toggleMedicineActive(id);
    res.json({ medicine });
  } catch (err) {
    next(err);
  }
}

export async function createOrder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const patientId =
      req.user.role === Role.ADMIN && req.body.patientId
        ? Number(req.body.patientId)
        : req.user.patientId;

    if (!patientId) {
      throw new AppError('Only patients can place medicine orders.', 403);
    }

    const order = await pharmacyService.createOrder(patientId, req.body);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
}

export async function listOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const result = await pharmacyService.listOrders(
      req.user,
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid order ID.', 400);
    const order = await pharmacyService.getOrderById(id, req.user);
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid order ID.', 400);
    const order = await pharmacyService.updateOrderStatus(id, req.body.status);
    res.json({ order });
  } catch (err) {
    next(err);
  }
}
