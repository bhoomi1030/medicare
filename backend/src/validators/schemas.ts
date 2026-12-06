import { z } from 'zod';

const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit Indian mobile number');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const doctorTimingsSchema = z.object({
  workingDays: z
    .array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']))
    .min(1, 'Select at least one working day'),
  startTime: z.string().regex(timeRegex, 'Start time must be HH:MM'),
  endTime: z.string().regex(timeRegex, 'End time must be HH:MM'),
  slotDurationMinutes: z.number().int().min(10).max(120).default(30),
  breakStart: z.string().regex(timeRegex).optional().or(z.literal('')),
  breakEnd: z.string().regex(timeRegex).optional().or(z.literal('')),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: indianPhoneSchema,
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  bloodGroup: z.string().trim().max(10).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: indianPhoneSchema.optional(),
  // Patient fields
  age: z.coerce.number().int().min(0).max(130).nullable().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).nullable().optional(),
  bloodGroup: z.string().trim().max(10).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  allergies: z.string().trim().max(500).nullable().optional(),
  emergencyContact: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Emergency contact must be a 10-digit Indian mobile number')
    .nullable()
    .optional()
    .or(z.literal('')),
  // Doctor fields
  specialization: z.string().trim().min(2).max(100).optional(),
  qualifications: z.string().trim().min(2).max(255).optional(),
  experienceYears: z.coerce.number().int().min(0).max(80).optional(),
  consultationFee: z.coerce.number().min(0).max(100000).optional(),
  bio: z.string().trim().max(2000).optional(),
  timings: doctorTimingsSchema.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

export const createAppointmentSchema = z.object({
  doctorId: z.coerce.number().int().positive(),
  patientId: z.coerce.number().int().positive().optional(),
  appointmentDate: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  slotTime: z.string().regex(timeRegex, 'Slot time must be HH:MM'),
  reason: z.string().trim().min(3, 'Please describe the reason for visit').max(500),
});

export const rescheduleAppointmentSchema = z.object({
  appointmentDate: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  slotTime: z.string().regex(timeRegex, 'Slot time must be HH:MM'),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['COMPLETED', 'NO_SHOW']),
});

export const prescriptionItemInputSchema = z.object({
  medicineId: z.coerce.number().int().positive(),
  dose: z.string().trim().min(1, 'Dose is required').max(80),
  frequency: z.string().trim().min(1, 'Frequency is required').max(80),
  duration: z.string().trim().min(1, 'Duration is required').max(80),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  instructions: z.string().trim().max(250).optional(),
});

export const createPrescriptionSchema = z.object({
  appointmentId: z.coerce.number().int().positive(),
  notes: z.string().trim().max(2000).default(''),
  items: z.array(prescriptionItemInputSchema).min(1, 'Add at least one medicine'),
});

export const updatePrescriptionSchema = z.object({
  notes: z.string().trim().max(2000).default(''),
  items: z.array(prescriptionItemInputSchema).min(1, 'Add at least one medicine'),
});

export const createMedicineSchema = z.object({
  name: z.string().trim().min(2).max(150),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1000).default(''),
  price: z.coerce.number().min(0, 'Price must be >= 0'),
  stock: z.coerce.number().int().min(0, 'Stock must be >= 0'),
  expiryDate: z.string().regex(dateRegex, 'Expiry date must be YYYY-MM-DD'),
  isActive: z.boolean().optional(),
});

export const updateStockSchema = z.object({
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
});

export const createOrderSchema = z.object({
  prescriptionId: z.coerce.number().int().positive().optional(),
  shippingAddress: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        medicineId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1, 'Quantity must be >= 1'),
      })
    )
    .min(1, 'Order must contain at least one medicine'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'DELIVERED', 'CANCELLED']),
});

export const createLabTestSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(1000).default(''),
  price: z.coerce.number().min(0),
  turnaroundHours: z.coerce.number().int().min(1),
  isActive: z.boolean().optional(),
});

export const createLabBookingSchema = z.object({
  labTestId: z.coerce.number().int().positive(),
  patientId: z.coerce.number().int().positive().optional(),
  appointmentId: z.coerce.number().int().positive().optional(),
  bookingDate: z.string().regex(dateRegex, 'Booking date must be YYYY-MM-DD'),
});

export const updateLabBookingStatusSchema = z.object({
  status: z.enum(['BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY']),
  reportNotes: z.string().trim().max(2000).optional(),
  reportUrl: z.string().trim().max(500).optional(),
});

export const createReviewSchema = z.object({
  appointmentId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(2, 'Please write a short review').max(1000),
});

export const adminCreateDoctorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(100).default('doctor123'),
  phone: indianPhoneSchema,
  specialization: z.string().trim().min(2).max(100),
  qualifications: z.string().trim().min(2).max(255),
  experienceYears: z.coerce.number().int().min(0).max(80),
  consultationFee: z.coerce.number().min(0).max(100000),
  bio: z.string().trim().max(2000).default(''),
  timings: doctorTimingsSchema,
  isAvailable: z.boolean().optional().default(true),
});

export const adminUpdateDoctorSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: indianPhoneSchema.optional(),
  specialization: z.string().trim().min(2).max(100).optional(),
  qualifications: z.string().trim().min(2).max(255).optional(),
  experienceYears: z.coerce.number().int().min(0).max(80).optional(),
  consultationFee: z.coerce.number().min(0).max(100000).optional(),
  bio: z.string().trim().max(2000).optional(),
  timings: doctorTimingsSchema.optional(),
  isAvailable: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const adminCreatePatientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(100).default('patient123'),
  phone: indianPhoneSchema,
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  bloodGroup: z.string().trim().max(10).optional(),
  address: z.string().trim().max(500).optional(),
  allergies: z.string().trim().max(500).optional(),
  emergencyContact: indianPhoneSchema.optional(),
});

export const adminUpdatePatientSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: indianPhoneSchema.optional(),
  age: z.coerce.number().int().min(0).max(130).nullable().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).nullable().optional(),
  bloodGroup: z.string().trim().max(10).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  allergies: z.string().trim().max(500).nullable().optional(),
  emergencyContact: indianPhoneSchema.nullable().optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

export const adminCreateStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(100),
  phone: indianPhoneSchema,
  role: z.enum(['ADMIN', 'PHARMACIST']),
});
