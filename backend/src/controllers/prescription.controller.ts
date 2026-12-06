import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as prescriptionService from '../services/prescription.service';
import { AppError } from '../utils/AppError';

export async function create(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const prescription = await prescriptionService.createPrescription(req.user, req.body);
    res.status(201).json({ prescription });
  } catch (err) {
    next(err);
  }
}

export async function update(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid prescription ID.', 400);
    const prescription = await prescriptionService.updatePrescription(
      id,
      req.user,
      req.body
    );
    res.json({ prescription });
  } catch (err) {
    next(err);
  }
}

export async function list(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const result = await prescriptionService.listPrescriptions(
      req.user,
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid prescription ID.', 400);
    const prescription = await prescriptionService.getPrescriptionById(id, req.user);
    res.json({ prescription });
  } catch (err) {
    next(err);
  }
}
