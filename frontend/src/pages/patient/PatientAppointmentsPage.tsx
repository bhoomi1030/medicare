import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import {
  Appointment,
  PaginatedResponse,
  PaginationMeta,
  SlotOption,
} from '../../types';
import {
  formatDisplayDate,
  formatINR,
  formatSlotTime,
  getTodayInputDate,
} from '../../utils/format';

export function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<'all' | 'upcoming' | 'past'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Reschedule modal state
  const [rescheduleAppt, setRescheduleAppt] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState(getTodayInputDate());
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [newSlot, setNewSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [savingReschedule, setSavingReschedule] = useState(false);

  const loadAppointments = async (targetPage = page) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        page: targetPage,
        limit: 10,
      };
      if (scope !== 'all') params.scope = scope;
      if (search.trim()) params.search = search.trim();

      const res = await api.get<PaginatedResponse<Appointment>>('/appointments', {
        params,
      });
      setAppointments(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch appointments'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, scope]);

  const handleCancel = async (id: number) => {
    try {
      await api.patch(`/appointments/${id}/cancel`);
      toast.success('Appointment cancelled.');
      loadAppointments(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not cancel appointment'));
    }
  };

  const openReschedule = async (appt: Appointment) => {
    setRescheduleAppt(appt);
    const initialDate =
      appt.appointmentDate >= getTodayInputDate()
        ? appt.appointmentDate
        : getTodayInputDate();
    setNewDate(initialDate);
    setNewSlot('');
    loadSlotsForModal(appt.doctorId, initialDate);
  };

  const loadSlotsForModal = async (doctorId: number, dateStr: string) => {
    setLoadingSlots(true);
    try {
      const res = await api.get<{ slots: SlotOption[] }>(
        `/doctors/${doctorId}/slots`,
        { params: { date: dateStr } }
      );
      setSlots(res.data.slots.filter((s) => s.available));
    } catch {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleAppt || !newDate || !newSlot) {
      toast.error('Select a new date and available slot.');
      return;
    }
    setSavingReschedule(true);
    try {
      await api.patch(`/appointments/${rescheduleAppt.id}/reschedule`, {
        appointmentDate: newDate,
        slotTime: newSlot,
      });
      toast.success('Appointment rescheduled successfully!');
      setRescheduleAppt(null);
      loadAppointments(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to reschedule'));
    } finally {
      setSavingReschedule(false);
    }
  };

  return (
    <DashboardLayout
      title="My Appointments"
      subtitle="Track upcoming consultations, reschedule, cancel, or view prescriptions"
      actions={
        <Link to="/patient/doctors">
          <Button size="sm">+ Book Appointment</Button>
        </Link>
      }
    >
      <div className="space-y-5">
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['all', 'upcoming', 'past'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setScope(tab);
                    setPage(1);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${
                    scope === tab
                      ? 'bg-teal-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                loadAppointments(1);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search doctor or reason..."
                  className="w-60 pl-9"
                />
              </div>
              <Button type="submit" size="sm" variant="outline">
                Search
              </Button>
            </form>
          </div>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading your appointments..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-6 w-6" />}
            title="No appointments found"
            description="You have no appointments matching this filter."
            action={
              <Link to="/patient/doctors">
                <Button size="sm">Find a Doctor</Button>
              </Link>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">ID</th>
                    <th className="px-5 py-3.5">Doctor</th>
                    <th className="px-5 py-3.5">Date & Slot</th>
                    <th className="px-5 py-3.5">Reason</th>
                    <th className="px-5 py-3.5">Fee</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        #APT-{a.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{a.doctor.name}</p>
                        <p className="text-xs text-slate-500">
                          {a.doctor.specialization}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                        {formatDisplayDate(a.appointmentDate)}
                        <span className="block text-xs font-medium text-teal-800">
                          {formatSlotTime(a.slotTime)}
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-slate-600">
                        {a.reason}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        {formatINR(a.doctor.consultationFee)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {a.status === 'CONFIRMED' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openReschedule(a)}
                              >
                                Reschedule
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => handleCancel(a.id)}
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                          {a.hasPrescription && (
                            <Link to="/patient/prescriptions">
                              <Button variant="secondary" size="sm">
                                View Rx
                              </Button>
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4">
              <Pagination meta={pagination} onPageChange={(p) => setPage(p)} />
            </div>
          </Card>
        )}
      </div>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleAppt)}
        onClose={() => setRescheduleAppt(null)}
        title={`Reschedule — ${rescheduleAppt?.doctor.name || ''}`}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Select New Date
            </label>
            <Input
              type="date"
              min={getTodayInputDate()}
              value={newDate}
              onChange={(e) => {
                const d = e.target.value;
                setNewDate(d);
                setNewSlot('');
                if (rescheduleAppt && d) {
                  loadSlotsForModal(rescheduleAppt.doctorId, d);
                }
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Available Time Slot
            </label>
            {loadingSlots ? (
              <p className="text-xs text-slate-500">Fetching live slots...</p>
            ) : slots.length === 0 ? (
              <p className="text-xs text-amber-700">
                No available slots on this date (weekly off or fully booked).
              </p>
            ) : (
              <Select
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
              >
                <option value="">Choose a slot</option>
                {slots.map((s) => (
                  <option key={s.time} value={s.time}>
                    {formatSlotTime(s.time)}
                  </option>
                ))}
              </Select>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRescheduleAppt(null)}>
              Close
            </Button>
            <Button
              disabled={savingReschedule || !newSlot}
              onClick={handleConfirmReschedule}
            >
              {savingReschedule ? 'Saving...' : 'Confirm Reschedule'}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
