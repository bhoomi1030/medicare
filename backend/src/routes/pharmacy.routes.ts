import { Router } from 'express';
import { Role } from '@prisma/client';
import * as pharmacyController from '../controllers/pharmacy.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createMedicineSchema,
  createOrderSchema,
  updateOrderStatusSchema,
  updateStockSchema,
} from '../validators/schemas';

export const medicineRouter = Router();
medicineRouter.use(authenticate);

medicineRouter.get('/', pharmacyController.listMedicines);
medicineRouter.get('/categories', pharmacyController.listCategories);
medicineRouter.post(
  '/',
  authorize(Role.PHARMACIST, Role.ADMIN),
  validateBody(createMedicineSchema),
  pharmacyController.createMedicine
);
medicineRouter.put(
  '/:id',
  authorize(Role.PHARMACIST, Role.ADMIN),
  validateBody(createMedicineSchema),
  pharmacyController.updateMedicine
);
medicineRouter.patch(
  '/:id/stock',
  authorize(Role.PHARMACIST, Role.ADMIN),
  validateBody(updateStockSchema),
  pharmacyController.updateStock
);
medicineRouter.patch(
  '/:id/toggle-active',
  authorize(Role.PHARMACIST, Role.ADMIN),
  pharmacyController.toggleMedicineActive
);

export const orderRouter = Router();
orderRouter.use(authenticate);

orderRouter.post(
  '/',
  authorize(Role.PATIENT, Role.ADMIN),
  validateBody(createOrderSchema),
  pharmacyController.createOrder
);
orderRouter.get(
  '/',
  authorize(Role.PATIENT, Role.PHARMACIST, Role.ADMIN),
  pharmacyController.listOrders
);
orderRouter.get(
  '/:id',
  authorize(Role.PATIENT, Role.PHARMACIST, Role.ADMIN),
  pharmacyController.getOrderById
);
orderRouter.patch(
  '/:id/status',
  authorize(Role.PHARMACIST, Role.ADMIN),
  validateBody(updateOrderStatusSchema),
  pharmacyController.updateOrderStatus
);
