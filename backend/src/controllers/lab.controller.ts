import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as labService from '../services/lab.service';
import { AppError } from '../utils/AppError';

export async function listTests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const result = await labService.listLabTests(
      req.user.role,
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createTest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const labTest = await labService.createLabTest(req.body);
    res.status(201).json({ labTest });
  } catch (err) {
    next(err);
  }
}

export async function updateTest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid lab test ID.', 400);
    const labTest = await labService.updateLabTest(id, req.body);
    res.json({ labTest });
  } catch (err) {
    next(err);
  }
}

export async function createBooking(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const booking = await labService.createLabBooking(req.user, req.body);
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function listBookings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const result = await labService.listLabBookings(
      req.user,
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid booking ID.', 400);
    const booking = await labService.getLabBookingById(id, req.user);
    res.json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid booking ID.', 400);
    const booking = await labService.updateLabBookingStatus(id, req.body);
    res.json({ booking });
  } catch (err) {
    next(err);
  }
}
