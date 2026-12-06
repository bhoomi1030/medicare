import { Router } from 'express';
import { Role } from '@prisma/client';
import * as adminController from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  adminCreateDoctorSchema,
  adminCreatePatientSchema,
  adminCreateStaffSchema,
  adminUpdateDoctorSchema,
  adminUpdatePatientSchema,
} from '../validators/schemas';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);

dashboardRouter.get(
  '/patient',
  authorize(Role.PATIENT),
  adminController.patientDashboard
);
dashboardRouter.get(
  '/doctor',
  authorize(Role.DOCTOR),
  adminController.doctorDashboard
);
dashboardRouter.get(
  '/pharmacist',
  authorize(Role.PHARMACIST, Role.ADMIN),
  adminController.pharmacistDashboard
);
dashboardRouter.get(
  '/admin',
  authorize(Role.ADMIN),
  adminController.adminDashboard
);

export const adminRouter = Router();
adminRouter.use(authenticate, authorize(Role.ADMIN));

adminRouter.get('/doctors', adminController.listDoctors);
adminRouter.post(
  '/doctors',
  validateBody(adminCreateDoctorSchema),
  adminController.createDoctor
);
adminRouter.put(
  '/doctors/:id',
  validateBody(adminUpdateDoctorSchema),
  adminController.updateDoctor
);
adminRouter.patch('/doctors/:id/status', adminController.toggleDoctorStatus);

adminRouter.get('/patients', adminController.listPatients);
adminRouter.post(
  '/patients',
  validateBody(adminCreatePatientSchema),
  adminController.createPatient
);
adminRouter.put(
  '/patients/:id',
  validateBody(adminUpdatePatientSchema),
  adminController.updatePatient
);
adminRouter.patch('/patients/:id/status', adminController.togglePatientStatus);

adminRouter.post(
  '/staff',
  validateBody(adminCreateStaffSchema),
  adminController.createStaff
);
adminRouter.get('/reports/export', adminController.exportReport);
