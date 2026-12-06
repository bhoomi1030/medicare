import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError('API endpoint not found.', 404));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const timestamp = new Date().toISOString();

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
      status: err.statusCode,
      timestamp,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const metaTarget = String(err.meta?.target || '');
      const msg = metaTarget.includes('email')
        ? 'Email address is already registered.'
        : 'Record conflicts with an existing active entry.';
      return res.status(409).json({
        message: msg,
        status: 409,
        timestamp,
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        message: 'Requested record was not found.',
        status: 404,
        timestamp,
      });
    }
  }

  console.error('[Unhandled Error]', err);
  return res.status(500).json({
    message: 'Internal server error. Please try again later.',
    status: 500,
    timestamp,
  });
}
