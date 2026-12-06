export type Role = 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'PHARMACIST';

export type AppointmentStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type OrderStatus = 'PENDING' | 'DELIVERED' | 'CANCELLED';
export type LabBookingStatus = 'BOOKED' | 'SAMPLE_COLLECTED' | 'REPORT_READY';

export interface DoctorTimings {
  workingDays: string[];
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  breakStart?: string;
  breakEnd?: string;
}

export interface DoctorProfile {
  id: number;
  userId: number;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: number;
  rating: number;
  bio: string;
  timings: DoctorTimings;
  isAvailable: boolean;
}

export interface PatientProfile {
  id: number;
  userId: number;
  age: number | null;
  gender: string | null;
  bloodGroup: string | null;
  address: string | null;
  allergies: string | null;
  emergencyContact: string | null;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  doctor?: DoctorProfile | null;
  patient?: PatientProfile | null;
}

export interface DoctorSummary {
  id: number;
  userId: number;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: number;
  rating: number;
  reviewCount?: number;
  bio: string;
  timings: DoctorTimings;
  isAvailable: boolean;
  isActive?: boolean;
  appointmentCount?: number;
  nextAvailableSlot?: {
    date: string;
    slotTime: string;
    label: string;
  } | null;
  availableToday?: boolean;
  availableTomorrow?: boolean;
  reviews?: Array<{
    id: number;
    rating: number;
    comment: string;
    createdAt: string;
    patientName: string;
  }>;
}

export interface SlotOption {
  time: string;
  available: boolean;
  reason: 'AVAILABLE' | 'BOOKED' | 'PAST';
}

export interface Appointment {
  id: number;
  patientId: number;
  doctorId: number;
  appointmentDate: string;
  slotTime: string;
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
  doctor: {
    id: number;
    name: string;
    email: string;
    phone: string;
    specialization: string;
    qualifications: string;
    consultationFee: number;
    isAvailable: boolean;
  };
  patient: {
    id: number;
    name: string;
    email: string;
    phone: string;
    age: number | null;
    gender: string | null;
    bloodGroup: string | null;
    allergies: string | null;
  };
  prescriptionId: number | null;
  hasPrescription: boolean;
  hasReview: boolean;
}

export interface Medicine {
  id: number;
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  expiryDate: string;
  isActive: boolean;
  isExpired: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export interface PrescriptionItem {
  id: number;
  medicineId: number;
  dose: string;
  frequency: string;
  duration: string;
  quantity: number;
  instructions: string | null;
  medicine: Medicine;
}

export interface Prescription {
  id: number;
  appointmentId: number;
  doctorId: number;
  patientId: number;
  notes: string;
  createdAt: string;
  appointment: {
    id: number;
    appointmentDate: string;
    slotTime: string;
    reason: string;
    status: AppointmentStatus;
  };
  doctor: {
    id: number;
    name: string;
    specialization: string;
    qualifications: string;
    phone: string;
  };
  patient: {
    id: number;
    name: string;
    age: number | null;
    gender: string | null;
    bloodGroup: string | null;
    phone: string;
    allergies: string | null;
  };
  items: PrescriptionItem[];
}

export interface Order {
  id: number;
  patientId: number;
  prescriptionId: number | null;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string | null;
  createdAt: string;
  patient: {
    id: number;
    name: string;
    email: string;
    phone: string;
  };
  items: Array<{
    id: number;
    medicineId: number;
    medicineName: string;
    category: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

export interface LabTest {
  id: number;
  name: string;
  description: string;
  price: number;
  turnaroundHours: number;
  isActive: boolean;
}

export interface LabBooking {
  id: number;
  patientId: number;
  labTestId: number;
  doctorId: number | null;
  appointmentId: number | null;
  bookingDate: string;
  status: LabBookingStatus;
  reportUrl: string | null;
  reportNotes: string | null;
  createdAt: string;
  labTest: LabTest;
  patient: {
    id: number;
    name: string;
    email: string;
    phone: string;
    age: number | null;
    gender: string | null;
    bloodGroup: string | null;
  };
  doctorName: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}
