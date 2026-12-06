import { NextFunction, Response } from 'express';
import { Role } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';
import * as appointmentService from '../services/appointment.service';
import { AppError } from '../utils/AppError';

export async function create(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const patientId =
      req.user.role === Role.ADMIN ? req.body.patientId : req.user.patientId;
    if (!patientId) throw new AppError('Patient ID is required.', 400);

    const appointment = await appointmentService.bookAppointment({
      patientId: Number(patientId),
      doctorId: req.body.doctorId,
      appointmentDate: req.body.appointmentDate,
      slotTime: req.body.slotTime,
      reason: req.body.reason,
    });
    res.status(201).json({ appointment });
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
    const result = await appointmentService.listAppointments(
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
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid appointment ID.', 400);
    const appointment = await appointmentService.getAppointmentById(id, req.user);
    res.json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function cancel(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid appointment ID.', 400);
    const appointment = await appointmentService.cancelAppointment(id, req.user);
    res.json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function reschedule(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid appointment ID.', 400);
    const appointment = await appointmentService.rescheduleAppointment(
      id,
      req.user,
      req.body
    );
    res.json({ appointment });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid appointment ID.', 400);
    const appointment = await appointmentService.updateAppointmentStatus(
      id,
      req.user,
      req.body.status
    );
    res.json({ appointment });
  } catch (err) {
    next(err);
  }
}
