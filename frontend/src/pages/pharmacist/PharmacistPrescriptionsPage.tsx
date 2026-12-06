import { useEffect, useState } from 'react';
import { FileText, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Pagination,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { PaginatedResponse, PaginationMeta, Prescription } from '../../types';
import { formatDisplayDate } from '../../utils/format';

export function PharmacistPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadPrescriptions = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Prescription>>('/prescriptions', {
        params: {
          page: targetPage,
          limit: 10,
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setPrescriptions(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch prescriptions'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrescriptions(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <DashboardLayout
      title="Prescriptions (View Only)"
      subtitle="Verify digital prescriptions issued by doctors for medicine dispensing"
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadPrescriptions(1);
            }}
            className="flex flex-wrap gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, doctor, or medicine..."
                className="pl-10"
              />
            </div>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading prescriptions..." />
        ) : prescriptions.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No prescriptions found"
            description="Digital prescriptions issued by doctors will appear here."
          />
        ) : (
          <div className="space-y-4">
            {prescriptions.map((rx) => (
              <Card key={rx.id} className="p-5">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      #RX-{rx.id} • Patient: {rx.patient.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Prescribed by {rx.doctor.name} ({rx.doctor.specialization}) on{' '}
                      {formatDisplayDate(rx.appointment.appointmentDate)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {rx.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-slate-50 p-3 text-slate-700"
                    >
                      <p className="font-semibold text-slate-900">
                        {item.medicine.name}
                      </p>
                      <p>
                        {item.dose} • {item.frequency} • Qty: {item.quantity}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
            <Pagination meta={pagination} onPageChange={(p) => setPage(p)} />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
