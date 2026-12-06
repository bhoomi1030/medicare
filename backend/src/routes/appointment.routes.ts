import { Router } from 'express';
import { Role } from '@prisma/client';
import * as appointmentController from '../controllers/appointment.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
} from '../validators/schemas';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(Role.PATIENT, Role.ADMIN),
  validateBody(createAppointmentSchema),
  appointmentController.create
);
router.get(
  '/',
  authorize(Role.PATIENT, Role.DOCTOR, Role.ADMIN),
  appointmentController.list
);
router.get(
  '/:id',
  authorize(Role.PATIENT, Role.DOCTOR, Role.ADMIN),
  appointmentController.getById
);
router.patch(
  '/:id/cancel',
  authorize(Role.PATIENT, Role.ADMIN),
  appointmentController.cancel
);
router.patch(
  '/:id/reschedule',
  authorize(Role.PATIENT, Role.ADMIN),
  validateBody(rescheduleAppointmentSchema),
  appointmentController.reschedule
);
router.patch(
  '/:id/status',
  authorize(Role.DOCTOR, Role.ADMIN),
  validateBody(updateAppointmentStatusSchema),
  appointmentController.updateStatus
);

export default router;
