import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, FileText, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { Appointment, PaginatedResponse, PaginationMeta } from '../../types';
import { formatDisplayDate, formatSlotTime } from '../../utils/format';

export function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadAppointments = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Appointment>>('/appointments', {
        params: {
          page: targetPage,
          limit: 10,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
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
  }, [page, statusFilter]);

  const handleStatusUpdate = async (
    id: number,
    status: 'COMPLETED' | 'NO_SHOW'
  ) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      toast.success(`Marked as ${status.replace('_', ' ')}`);
      loadAppointments(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Status update failed'));
    }
  };

  return (
    <DashboardLayout
      title="My Appointments"
      subtitle="Manage all assigned patient consultations"
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadAppointments(1);
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient name or reason..."
                className="pl-10"
              />
            </div>
            <Select
              className="w-44"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="NO_SHOW">No Show</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading appointments..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-6 w-6" />}
            title="No appointments found"
            description="No patient consultations match your filter."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Patient</th>
                    <th className="px-5 py-3.5">Date & Slot</th>
                    <th className="px-5 py-3.5">Reason</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {a.patient.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {a.patient.age ? `${a.patient.age}y` : ''}{' '}
                          {a.patient.gender || ''}{' '}
                          {a.patient.bloodGroup ? `• ${a.patient.bloodGroup}` : ''}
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
                      <td className="px-5 py-3.5">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          {a.status === 'CONFIRMED' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleStatusUpdate(a.id, 'COMPLETED')}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleStatusUpdate(a.id, 'NO_SHOW')}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                No-show
                              </Button>
                            </>
                          )}
                          {(a.status === 'CONFIRMED' || a.status === 'COMPLETED') && (
                            <Link to={`/doctor/prescriptions?appointmentId=${a.id}`}>
                              <Button size="sm" variant="secondary">
                                <FileText className="h-3.5 w-3.5" />
                                {a.hasPrescription ? 'Edit Rx' : 'Write Rx'}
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
    </DashboardLayout>
  );
}
