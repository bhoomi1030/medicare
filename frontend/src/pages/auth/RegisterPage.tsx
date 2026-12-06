import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Activity, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';
import { Button, Card, Input, Select } from '../../components/ui';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email is required'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  age: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other', '']).optional(),
  bloodGroup: z.string().optional(),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      age: '',
      gender: '',
      bloodGroup: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitting(true);
    try {
      const user = await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        ...(values.age ? { age: Number(values.age) } : {}),
        ...(values.gender ? { gender: values.gender } : {}),
        ...(values.bloodGroup ? { bloodGroup: values.bloodGroup } : {}),
      });
      toast.success('Patient account created successfully!');
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 sm:p-6">
      <Card className="w-full max-w-lg p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-900 text-emerald-400">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-slate-900">MediCare</p>
            <p className="text-xs text-slate-500">Patient Self-Registration</p>
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-bold text-slate-900">
          Create your patient account
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Doctors, pharmacists, and administrators are onboarded by hospital Admin.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Full Name *
            </label>
            <Input placeholder="e.g. Ananya Verma" {...register('name')} />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Email Address *
              </label>
              <Input
                type="email"
                placeholder="you@example.com"
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Mobile Number (10 digits) *
              </label>
              <Input placeholder="9876543210" {...register('phone')} />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Password (min 6 characters) *
            </label>
            <Input
              type="password"
              placeholder="Create a strong password"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Age
              </label>
              <Input type="number" min={0} max={130} placeholder="28" {...register('age')} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Gender
              </label>
              <Select {...register('gender')}>
                <option value="">Select</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Blood Group
              </label>
              <Select {...register('bloodGroup')}>
                <option value="">Select</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </Select>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? 'Creating account...' : 'Register as Patient'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-teal-800 hover:underline">
            Sign in here
          </Link>
        </p>
      </Card>
    </div>
  );
}
