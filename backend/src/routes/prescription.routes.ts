import { Router } from 'express';
import { Role } from '@prisma/client';
import * as prescriptionController from '../controllers/prescription.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createPrescriptionSchema,
  updatePrescriptionSchema,
} from '../validators/schemas';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(Role.DOCTOR, Role.ADMIN),
  validateBody(createPrescriptionSchema),
  prescriptionController.create
);
router.put(
  '/:id',
  authorize(Role.DOCTOR, Role.ADMIN),
  validateBody(updatePrescriptionSchema),
  prescriptionController.update
);
router.get(
  '/',
  authorize(Role.PATIENT, Role.DOCTOR, Role.PHARMACIST, Role.ADMIN),
  prescriptionController.list
);
router.get(
  '/:id',
  authorize(Role.PATIENT, Role.DOCTOR, Role.PHARMACIST, Role.ADMIN),
  prescriptionController.getById
);

export default router;
