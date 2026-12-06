import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  KpiCard,
  LoadingSpinner,
  Modal,
  Select,
  StatusBadge,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { Appointment, LabTest, PaginatedResponse } from '../../types';
import {
  formatINR,
  formatSlotTime,
  getInitials,
  getTodayInputDate,
} from '../../utils/format';

interface DoctorDashboardData {
  doctor: {
    id: number;
    name: string;
    specialization: string;
    qualifications: string;
    experienceYears: number;
    consultationFee: number;
    rating: number;
  } | null;
  kpis: {
    todayAppointments: number;
    upcomingAppointments: number;
    completedAppointments: number;
    totalPatients: number;
    prescriptionsWritten: number;
  };
  todayQueue: Appointment[];
}

export function DoctorDashboardPage() {
  const [data, setData] = useState<DoctorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const [labModalAppt, setLabModalAppt] = useState<Appointment | null>(null);
  const [labTests, setLabTests] = useState<LabTest[]>([]);
  const [selectedTestId, setSelectedTestId] = useState('');
  const [labDate, setLabDate] = useState(getTodayInputDate());
  const [orderingLab, setOrderingLab] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get<DoctorDashboardData>('/dashboard/doctor');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load doctor dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleStatusUpdate = async (
    apptId: number,
    status: 'COMPLETED' | 'NO_SHOW'
  ) => {
    try {
      await api.patch(`/appointments/${apptId}/status`, { status });
      toast.success(`Appointment marked as ${status.replace('_', ' ')}`);
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status'));
    }
  };

  const openOrderLabModal = async (appt: Appointment) => {
    setLabModalAppt(appt);
    try {
      const res = await api.get<PaginatedResponse<LabTest>>('/lab-tests?limit=50');
      setLabTests(res.data.data);
      if (res.data.data[0]) setSelectedTestId(String(res.data.data[0].id));
    } catch {
      setLabTests([]);
    }
  };

  const handleOrderLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labModalAppt || !selectedTestId) return;
    setOrderingLab(true);
    try {
      await api.post('/lab-bookings', {
        labTestId: Number(selectedTestId),
        appointmentId: labModalAppt.id,
        bookingDate: labDate,
      });
      toast.success('Laboratory test ordered for patient!');
      setLabModalAppt(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to order lab test'));
    } finally {
      setOrderingLab(false);
    }
  };

  return (
    <DashboardLayout
      title={data?.doctor ? `Welcome, ${data.doctor.name}` : 'Doctor Dashboard'}
      subtitle={
        data?.doctor
          ? `${data.doctor.specialization} • ${data.doctor.qualifications} • Fee: ${formatINR(data.doctor.consultationFee)}`
          : "Today's queue & clinical schedule"
      }
      actions={
        <Link to="/doctor/prescriptions">
          <Button size="sm">
            <FileText className="h-3.5 w-3.5" />
            Prescriptions
          </Button>
        </Link>
      }
    >
      {loading || !data ? (
        <LoadingSpinner label="Loading today's appointment queue..." />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Today's Queue"
              value={data.kpis.todayAppointments}
              sublabel="Scheduled for today"
              icon={<Clock className="h-5 w-5" />}
            />
            <KpiCard
              label="Upcoming"
              value={data.kpis.upcomingAppointments}
              sublabel="Confirmed visits"
              icon={<Calendar className="h-5 w-5" />}
              accentClass="bg-sky-50 text-sky-700"
            />
            <KpiCard
              label="Completed"
              value={data.kpis.completedAppointments}
              sublabel="Total consultations"
              icon={<CheckCircle2 className="h-5 w-5" />}
              accentClass="bg-emerald-50 text-emerald-700"
            />
            <KpiCard
              label="Assigned Patients"
              value={data.kpis.totalPatients}
              sublabel={`${data.kpis.prescriptionsWritten} Rx issued`}
              icon={<Users className="h-5 w-5" />}
              accentClass="bg-amber-50 text-amber-700"
            />
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Today’s Patient Queue
                </h2>
                <p className="text-xs text-slate-500">
                  Ordered by appointment slot time
                </p>
              </div>
              <Link
                to="/doctor/appointments"
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                View all appointments
              </Link>
            </div>

            {data.todayQueue.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Calendar className="h-6 w-6" />}
                  title="No appointments in today's queue"
                  description="Upcoming scheduled appointments for today will appear here in slot order."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.todayQueue.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-900 text-xs font-bold text-white">
                        {getInitials(appt.patient.name)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {appt.patient.name}
                          </p>
                          <StatusBadge status={appt.status} />
                        </div>
                        <p className="text-xs text-slate-500">
                          <strong className="text-teal-800">
                            {formatSlotTime(appt.slotTime)}
                          </strong>{' '}
                          • {appt.reason}
                          {appt.patient.age ? ` • ${appt.patient.age}y` : ''}
                          {appt.patient.bloodGroup ? ` • ${appt.patient.bloodGroup}` : ''}
                        </p>
                        {appt.patient.allergies && (
                          <p className="text-[11px] text-amber-700">
                            Allergies: {appt.patient.allergies}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {appt.status === 'CONFIRMED' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleStatusUpdate(appt.id, 'COMPLETED')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Complete
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(appt.id, 'NO_SHOW')}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            No-show
                          </Button>
                        </>
                      )}

                      {appt.status !== 'NO_SHOW' && (
                        <Link to={`/doctor/prescriptions?appointmentId=${appt.id}`}>
                          <Button size="sm" variant="secondary">
                            <FileText className="h-3.5 w-3.5" />
                            {appt.hasPrescription ? 'Edit Rx' : 'Write Rx'}
                          </Button>
                        </Link>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openOrderLabModal(appt)}
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        Order Lab Test
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Order Lab Test Modal */}
      <Modal
        open={Boolean(labModalAppt)}
        onClose={() => setLabModalAppt(null)}
        title={`Order Lab Test — ${labModalAppt?.patient.name || ''}`}
      >
        <form onSubmit={handleOrderLab} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Select Diagnostic Test
            </label>
            <Select
              value={selectedTestId}
              onChange={(e) => setSelectedTestId(e.target.value)}
            >
              {labTests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {formatINR(t.price)} ({t.turnaroundHours}h)
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Test Date
            </label>
            <Input
              type="date"
              min={getTodayInputDate()}
              value={labDate}
              onChange={(e) => setLabDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLabModalAppt(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={orderingLab}>
              {orderingLab ? 'Ordering...' : 'Order Lab Test'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
