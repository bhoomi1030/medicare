import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as doctorService from '../services/doctor.service';
import { AppError } from '../utils/AppError';

export async function listDoctors(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await doctorService.listDoctors(req.query as Record<string, unknown>);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function listSpecializations(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const specializations = await doctorService.listSpecializations();
    res.json({ specializations });
  } catch (err) {
    next(err);
  }
}

export async function getDoctor(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid doctor ID.', 400);
    const doctor = await doctorService.getDoctorById(id);
    res.json({ doctor });
  } catch (err) {
    next(err);
  }
}

export async function getDoctorSlots(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid doctor ID.', 400);
    const date = typeof req.query.date === 'string' ? req.query.date : '';
    const result = await doctorService.getDoctorLiveSlots(id, date);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid doctor ID.', 400);
    if (!req.user?.patientId) throw new AppError('Only patients can submit reviews.', 403);
    const review = await doctorService.addDoctorReview(id, req.user.patientId, req.body);
    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
}
