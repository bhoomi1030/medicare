import { Router } from 'express';
import { Role } from '@prisma/client';
import * as doctorController from '../controllers/doctor.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createReviewSchema } from '../validators/schemas';

const router = Router();

router.get('/', doctorController.listDoctors);
router.get('/specializations', doctorController.listSpecializations);
router.get('/:id', doctorController.getDoctor);
router.get('/:id/slots', doctorController.getDoctorSlots);
router.post(
  '/:id/reviews',
  authenticate,
  authorize(Role.PATIENT),
  validateBody(createReviewSchema),
  doctorController.createReview
);

export default router;
