import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/jwt';
import { prisma } from '../config/prisma';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: Role;
    name: string;
    doctorId?: number;
    patientId?: number;
  };
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Invalid authorization token.', 401));
    }

    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        role: true,
        name: true,
        isActive: true,
        doctor: { select: { id: true } },
        patient: { select: { id: true } },
      },
    });

    if (!user) {
      return next(new AppError('User account no longer exists.', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated. Contact admin.', 403));
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      doctorId: user.doctor?.id,
      patientId: user.patient?.id,
    };

    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired session token. Please sign in again.', 401));
  }
}

export function authorize(...allowedRoles: Role[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. This action requires ${allowedRoles.join(' or ')} role.`,
          403
        )
      );
    }
    return next();
  };
}
