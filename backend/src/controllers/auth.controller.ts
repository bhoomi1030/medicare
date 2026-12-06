import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as authService from '../services/auth.service';
import { AppError } from '../utils/AppError';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.registerPatient(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.loginUser(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const user = await authService.getCurrentUserProfile(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const user = await authService.updateOwnProfile(
      req.user.id,
      req.user.role,
      req.body
    );
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const result = await authService.changeOwnPassword(
      req.user.id,
      req.body.currentPassword,
      req.body.newPassword
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
