import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as dashboardService from '../services/dashboard.service';
import * as adminService from '../services/admin.service';
import { AppError } from '../utils/AppError';

export async function patientDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user?.patientId) throw new AppError('Patient profile not found.', 404);
    const data = await dashboardService.getPatientDashboard(req.user.patientId);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function doctorDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user?.doctorId) throw new AppError('Doctor profile not found.', 404);
    const data = await dashboardService.getDoctorDashboard(req.user.doctorId);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function pharmacistDashboard(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await dashboardService.getPharmacistDashboard();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function adminDashboard(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await dashboardService.getAdminDashboard();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function listDoctors(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await adminService.adminListDoctors(
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createDoctor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const doctor = await adminService.adminCreateDoctor(req.body);
    res.status(201).json({ doctor });
  } catch (err) {
    next(err);
  }
}

export async function updateDoctor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid doctor ID.', 400);
    const doctor = await adminService.adminUpdateDoctor(id, req.body);
    res.json({ doctor });
  } catch (err) {
    next(err);
  }
}

export async function toggleDoctorStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid doctor ID.', 400);
    const doctor = await adminService.adminToggleDoctorStatus(id);
    res.json({ doctor });
  } catch (err) {
    next(err);
  }
}

export async function listPatients(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await adminService.adminListPatients(
      req.query as Record<string, unknown>
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createPatient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const patient = await adminService.adminCreatePatient(req.body);
    res.status(201).json({ patient });
  } catch (err) {
    next(err);
  }
}

export async function updatePatient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid patient ID.', 400);
    const patient = await adminService.adminUpdatePatient(id, req.body);
    res.json({ patient });
  } catch (err) {
    next(err);
  }
}

export async function togglePatientStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid patient ID.', 400);
    const patient = await adminService.adminTogglePatientStatus(id);
    res.json({ patient });
  } catch (err) {
    next(err);
  }
}

export async function createStaff(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await adminService.adminCreateStaff(req.body);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function exportReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const type = typeof req.query.type === 'string' ? req.query.type : 'patients';
    const { filename, csv } = await adminService.exportAdminCsv(type);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
