import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Pill,
  ShieldCheck,
  Stethoscope,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';
import { Role } from '../../types';
import { Button, Input } from '../../components/ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const ROLE_CARDS: Array<{
  role: Role;
  label: string;
  subtitle: string;
  demoEmail: string;
  demoPassword: string;
  icon: React.ReactNode;
}> = [
  {
    role: 'PATIENT',
    label: 'Patient',
    subtitle: 'Book doctors, view Rx & order medicines',
    demoEmail: 'priya@medicare.in',
    demoPassword: 'patient123',
    icon: <UserIcon className="h-4 w-4" />,
  },
  {
    role: 'DOCTOR',
    label: 'Doctor',
    subtitle: "Manage today's queue & write Rx",
    demoEmail: 'dr.rao@medicare.in',
    demoPassword: 'doctor123',
    icon: <Stethoscope className="h-4 w-4" />,
  },
  {
    role: 'ADMIN',
    label: 'Admin',
    subtitle: 'Hospital analytics, staff & reports',
    demoEmail: 'admin@medicare.in',
    demoPassword: 'admin123',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    role: 'PHARMACIST',
    label: 'Pharmacist',
    subtitle: 'Inventory stock & order fulfilment',
    demoEmail: 'pharma@medicare.in',
    demoPassword: 'pharma123',
    icon: <Pill className="h-4 w-4" />,
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<Role>('PATIENT');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleSelectRoleCard = (card: (typeof ROLE_CARDS)[number]) => {
    setSelectedRole(card.role);
    setValue('email', card.demoEmail, { shouldValidate: true });
    setValue('password', card.demoPassword, { shouldValidate: true });
  };

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const loggedInUser = await login(values.email, values.password);
      toast.success(`Welcome back, ${loggedInUser.name}!`);
      navigate(getDashboardPathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 sm:p-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-12">
        {/* Left Deep Teal Panel */}
        <div className="flex flex-col justify-between bg-teal-950 p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-teal-950">
                <Activity className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight">MediCare</span>
            </div>
            <h1 className="mt-6 text-2xl font-bold leading-snug sm:text-3xl">
              Your health, organised.
            </h1>
            <p className="mt-2 text-sm text-teal-200">
              Appointments, digital prescriptions, lab reports & pharmacy stock in one unified platform.
            </p>

            <div className="mt-7 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                Select Role (Quick Demo Fill)
              </p>
              {ROLE_CARDS.map((card) => {
                const active = selectedRole === card.role;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => handleSelectRoleCard(card)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                      active
                        ? 'border-emerald-400 bg-white text-slate-900 shadow-sm'
                        : 'border-teal-800/80 bg-teal-900/50 text-white hover:bg-teal-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-teal-900 text-white'
                            : 'bg-teal-800 text-emerald-300'
                        }`}
                      >
                        {card.icon}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{card.label}</p>
                        <p
                          className={`text-xs ${
                            active ? 'text-slate-500' : 'text-teal-200/80'
                          }`}
                        >
                          {card.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 ${
                        active ? 'text-teal-800' : 'text-teal-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-8 text-xs text-teal-300/80">
            Smart Hospital & Pharmacy Management System
          </p>
        </div>

        {/* Right Sign-in Form */}
        <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">
              Sign in to continue to your MediCare portal
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <Input
                  type="email"
                  placeholder="you@medicare.in"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      toast.info('Contact hospital administrator to reset credentials.')
                    }
                    className="text-xs font-medium text-teal-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  type="password"
                  placeholder="••••••••"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                Active role hint:{' '}
                <strong className="text-teal-800">{selectedRole}</strong>{' '}
                (server verifies role automatically from your account)
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              New patient?{' '}
              <Link
                to="/register"
                className="font-semibold text-teal-800 hover:underline"
              >
                Create a patient account
              </Link>
            </p>

            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-teal-950">
              <p className="font-semibold text-teal-900">
                Demo credentials (click any role card on the left to auto-fill):
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                <span>Patient: priya@medicare.in / patient123</span>
                <span>Doctor: dr.rao@medicare.in / doctor123</span>
                <span>Admin: admin@medicare.in / admin123</span>
                <span>Pharmacist: pharma@medicare.in / pharma123</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
