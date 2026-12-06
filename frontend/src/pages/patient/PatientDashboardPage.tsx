import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  FileText,
  FlaskConical,
  Pill,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  KpiCard,
  LoadingSpinner,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { Appointment } from '../../types';
import {
  formatDisplayDate,
  formatINR,
  formatSlotTime,
  getInitials,
} from '../../utils/format';

interface PatientDashboardData {
  kpis: {
    upcomingAppointments: number;
    activePrescriptions: number;
    labReportsReady: number;
    monthlyMedicineSpend: number;
  };
  notificationsCount: number;
  nextAppointment: Appointment | null;
  recentVisits: Appointment[];
}

export function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<PatientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get<PatientDashboardData>('/dashboard/patient');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCancelNext = async (apptId: number) => {
    try {
      await api.patch(`/appointments/${apptId}/cancel`);
      toast.success('Appointment cancelled.');
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to cancel appointment'));
    }
  };

  const firstName = user?.name.split(' ')[0] || 'Patient';

  return (
    <DashboardLayout
      title={`Namaste, ${firstName}`}
      subtitle="Here's your health summary for today"
      actions={
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-teal-900 border border-emerald-200">
          <Bell className="h-3.5 w-3.5 text-teal-700" />
          <span>{data?.notificationsCount ?? 0} notifications</span>
        </div>
      }
    >
      {loading || !data ? (
        <LoadingSpinner label="Loading your health dashboard..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Upcoming"
              value={data.kpis.upcomingAppointments}
              sublabel="Confirmed appointments"
              icon={<Calendar className="h-5 w-5" />}
            />
            <KpiCard
              label="Prescriptions"
              value={data.kpis.activePrescriptions}
              sublabel="Digital Rx records"
              icon={<FileText className="h-5 w-5" />}
              accentClass="bg-emerald-50 text-emerald-700"
            />
            <KpiCard
              label="Lab Reports"
              value={data.kpis.labReportsReady}
              sublabel="Reports ready to view"
              icon={<FlaskConical className="h-5 w-5" />}
              accentClass="bg-sky-50 text-sky-700"
            />
            <KpiCard
              label="Medicines"
              value={formatINR(data.kpis.monthlyMedicineSpend)}
              sublabel="Spend this month"
              icon={<ShoppingBag className="h-5 w-5" />}
              accentClass="bg-amber-50 text-amber-700"
            />
          </div>

          {/* Next Appointment + Quick Actions */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Next Appointment
                </h2>
                <Link
                  to="/patient/appointments"
                  className="text-xs font-medium text-teal-800 hover:underline"
                >
                  View all
                </Link>
              </div>

              {data.nextAppointment ? (
                <div className="mt-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-900 text-base font-bold text-white">
                      {getInitials(data.nextAppointment.doctor.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold text-slate-900">
                        {data.nextAppointment.doctor.name}
                      </p>
                      <p className="text-sm text-slate-600">
                        {data.nextAppointment.doctor.specialization} •{' '}
                        <span className="font-medium text-teal-800">
                          {formatDisplayDate(data.nextAppointment.appointmentDate)} at{' '}
                          {formatSlotTime(data.nextAppointment.slotTime)}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Reason: {data.nextAppointment.reason}
                      </p>
                    </div>
                    <StatusBadge status={data.nextAppointment.status} />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <Button
                      size="sm"
                      onClick={() => navigate('/patient/appointments')}
                    >
                      View / Reschedule
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCancelNext(data.nextAppointment!.id)}
                    >
                      Cancel Appointment
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      No upcoming appointments scheduled
                    </p>
                    <p className="text-xs text-slate-500">
                      Search specialists and book a live slot in seconds.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate('/patient/doctors')}
                  >
                    <Plus className="h-4 w-4" />
                    Book Appointment
                  </Button>
                </div>
              )}
            </Card>

            <Card className="bg-teal-950 p-6 text-white lg:col-span-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-teal-300">
                Quick Actions
              </h2>
              <p className="mt-1 text-xs text-teal-200">
                Jump directly to clinical and pharmacy services
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link
                  to="/patient/doctors"
                  className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-3 text-xs font-semibold text-teal-950 hover:bg-emerald-50"
                >
                  <Plus className="h-4 w-4 text-teal-700" />
                  Book Appointment
                </Link>
                <Link
                  to="/patient/lab-tests"
                  className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-3 text-xs font-semibold text-teal-950 hover:bg-emerald-50"
                >
                  <FlaskConical className="h-4 w-4 text-teal-700" />
                  Book Lab Test
                </Link>
                <Link
                  to="/patient/pharmacy"
                  className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-3 text-xs font-semibold text-teal-950 hover:bg-emerald-50"
                >
                  <Pill className="h-4 w-4 text-teal-700" />
                  Order Medicine
                </Link>
                <Link
                  to="/patient/prescriptions"
                  className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-3 text-xs font-semibold text-teal-950 hover:bg-emerald-50"
                >
                  <FileText className="h-4 w-4 text-teal-700" />
                  View Prescriptions
                </Link>
              </div>
            </Card>
          </div>

          {/* Recent Visits & Prescriptions Table */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Visits & Consultations
              </h2>
              <Link
                to="/patient/appointments"
                className="text-xs font-medium text-teal-800 hover:underline"
              >
                See full history
              </Link>
            </div>
            {data.recentVisits.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No consultations yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date & Time</th>
                      <th className="px-6 py-3">Doctor</th>
                      <th className="px-6 py-3">Reason</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentVisits.map((visit) => (
                      <tr key={visit.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-6 py-3.5 text-slate-700">
                          {formatDisplayDate(visit.appointmentDate)} •{' '}
                          {formatSlotTime(visit.slotTime)}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          {visit.doctor.name}
                          <span className="block text-xs font-normal text-slate-500">
                            {visit.doctor.specialization}
                          </span>
                        </td>
                        <td className="max-w-xs truncate px-6 py-3.5 text-slate-600">
                          {visit.reason}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={visit.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          {visit.hasPrescription ? (
                            <Link
                              to="/patient/prescriptions"
                              className="text-xs font-semibold text-teal-800 hover:underline"
                            >
                              View Rx
                            </Link>
                          ) : (
                            <Link
                              to="/patient/appointments"
                              className="text-xs font-medium text-slate-500 hover:text-slate-800"
                            >
                              Details
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
