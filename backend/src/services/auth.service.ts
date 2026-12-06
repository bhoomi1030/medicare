import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';

const SALT_ROUNDS = 10;

export async function registerPatient(input: {
  name: string;
  email: string;
  password: string;
  phone: string;
  age?: number;
  gender?: string;
  bloodGroup?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existing) {
    throw new AppError('Email address is already registered.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash,
        phone: input.phone,
        role: Role.PATIENT,
        patient: {
          create: {
            age: input.age ?? null,
            gender: input.gender ?? null,
            bloodGroup: input.bloodGroup ?? null,
          },
        },
      },
      include: {
        patient: true,
      },
    });
    return createdUser;
  });

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    include: {
      doctor: true,
      patient: true,
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(input.password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact admin.', 403);
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function getCurrentUserProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      doctor: true,
      patient: true,
    },
  });
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return sanitizeUser(user);
}

export async function updateOwnProfile(
  userId: number,
  role: Role,
  input: Record<string, unknown>
) {
  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        ...(input.name !== undefined ? { name: String(input.name) } : {}),
        ...(input.phone !== undefined ? { phone: String(input.phone) } : {}),
      },
    });

    if (role === Role.PATIENT) {
      await tx.patient.update({
        where: { userId },
        data: {
          ...(input.age !== undefined ? { age: input.age as number | null } : {}),
          ...(input.gender !== undefined ? { gender: input.gender as string | null } : {}),
          ...(input.bloodGroup !== undefined
            ? { bloodGroup: input.bloodGroup as string | null }
            : {}),
          ...(input.address !== undefined ? { address: input.address as string | null } : {}),
          ...(input.allergies !== undefined
            ? { allergies: input.allergies as string | null }
            : {}),
          ...(input.emergencyContact !== undefined
            ? {
                emergencyContact:
                  input.emergencyContact === '' ? null : (input.emergencyContact as string | null),
              }
            : {}),
        },
      });
    }

    if (role === Role.DOCTOR) {
      await tx.doctor.update({
        where: { userId },
        data: {
          ...(input.specialization !== undefined
            ? { specialization: String(input.specialization) }
            : {}),
          ...(input.qualifications !== undefined
            ? { qualifications: String(input.qualifications) }
            : {}),
          ...(input.experienceYears !== undefined
            ? { experienceYears: Number(input.experienceYears) }
            : {}),
          ...(input.consultationFee !== undefined
            ? { consultationFee: Number(input.consultationFee) }
            : {}),
          ...(input.bio !== undefined ? { bio: String(input.bio) } : {}),
          ...(input.timings !== undefined ? { timings: input.timings as object } : {}),
        },
      });
    }

    return tx.user.findUniqueOrThrow({
      where: { id: userId },
      include: { doctor: true, patient: true },
    });
  });

  return sanitizeUser(updated);
}

export async function changeOwnPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  return { message: 'Password updated successfully.' };
}

export function sanitizeUser(user: {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  doctor?: unknown;
  patient?: unknown;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    doctor: user.doctor ?? null,
    patient: user.patient ?? null,
  };
}
