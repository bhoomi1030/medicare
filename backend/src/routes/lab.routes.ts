import { Router } from 'express';
import { Role } from '@prisma/client';
import * as labController from '../controllers/lab.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createLabBookingSchema,
  createLabTestSchema,
  updateLabBookingStatusSchema,
} from '../validators/schemas';

export const labTestRouter = Router();
labTestRouter.use(authenticate);

labTestRouter.get('/', labController.listTests);
labTestRouter.post(
  '/',
  authorize(Role.ADMIN),
  validateBody(createLabTestSchema),
  labController.createTest
);
labTestRouter.put(
  '/:id',
  authorize(Role.ADMIN),
  validateBody(createLabTestSchema),
  labController.updateTest
);

export const labBookingRouter = Router();
labBookingRouter.use(authenticate);

labBookingRouter.post(
  '/',
  authorize(Role.PATIENT, Role.DOCTOR, Role.ADMIN),
  validateBody(createLabBookingSchema),
  labController.createBooking
);
labBookingRouter.get(
  '/',
  authorize(Role.PATIENT, Role.DOCTOR, Role.ADMIN),
  labController.listBookings
);
labBookingRouter.get(
  '/:id',
  authorize(Role.PATIENT, Role.DOCTOR, Role.ADMIN),
  labController.getBookingById
);
labBookingRouter.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validateBody(updateLabBookingStatusSchema),
  labController.updateBookingStatus
);
