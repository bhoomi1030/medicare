import React, { useEffect, useState } from 'react';
import { FlaskConical, Plus } from 'lucide-react';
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
  LabBooking,
  LabTest,
  PaginatedResponse,
  PaginationMeta,
} from '../../types';
import {
  formatDisplayDate,
  formatINR,
  formatSlotTime,
  getTodayInputDate,
} from '../../utils/format';

export function DoctorLabOrdersPage() {
  const [bookings, setBookings] = useState<LabBooking[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [appointmentId, setAppointmentId] = useState('');
  const [labTestId, setLabTestId] = useState('');
  const [bookingDate, setBookingDate] = useState(getTodayInputDate());
  const [saving, setSaving] = useState(false);

  const loadData = async (targetPage = page) => {
    setLoading(true);
    try {
      const [bookRes, apptRes, testRes] = await Promise.all([
        api.get<PaginatedResponse<LabBooking>>('/lab-bookings', {
          params: { page: targetPage, limit: 10 },
        }),
        api.get<PaginatedResponse<Appointment>>('/appointments?limit=50'),
        api.get<PaginatedResponse<LabTest>>('/lab-tests?limit=50'),
      ]);
      setBookings(bookRes.data.data);
      setPagination(bookRes.data.pagination);
      setAppointments(apptRes.data.data);
      setTests(testRes.data.data);
      if (apptRes.data.data[0]) setAppointmentId(String(apptRes.data.data[0].id));
      if (testRes.data.data[0]) setLabTestId(String(testRes.data.data[0].id));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch lab orders'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleOrderLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointmentId || !labTestId) {
      toast.error('Select an appointment and lab test.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/lab-bookings', {
        appointmentId: Number(appointmentId),
        labTestId: Number(labTestId),
        bookingDate,
      });
      toast.success('Lab test ordered!');
      setModalOpen(false);
      loadData(1);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to order lab test'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Ordered Laboratory Tests"
      subtitle="Order diagnostic tests for your patients and monitor results"
      actions={
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Order Lab Test
        </Button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading lab orders..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-6 w-6" />}
          title="No lab tests ordered yet"
          description="Order a diagnostic test linked to one of your patient visits."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              Order Lab Test
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Test</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Report Findings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {b.patient.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {b.labTest.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDisplayDate(b.bookingDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="max-w-md px-5 py-3.5 text-xs text-slate-600">
                      {b.reportNotes || 'Pending lab processing'}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Order Laboratory Test"
      >
        <form onSubmit={handleOrderLab} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Patient Appointment
            </label>
            <Select
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
            >
              {appointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.patient.name} — {formatDisplayDate(a.appointmentDate)}{' '}
                  {formatSlotTime(a.slotTime)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Lab Test
            </label>
            <Select
              value={labTestId}
              onChange={(e) => setLabTestId(e.target.value)}
            >
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({formatINR(t.price)})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Booking Date
            </label>
            <Input
              type="date"
              min={getTodayInputDate()}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Ordering...' : 'Order Test'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
