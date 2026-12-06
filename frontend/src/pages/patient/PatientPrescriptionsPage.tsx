import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Printer, Search, ShoppingCart } from 'lucide-react';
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
  StatusBadge,
} from '../../components/ui';
import { useCart } from '../../context/CartContext';
import { api, getApiErrorMessage } from '../../services/api';
import { PaginatedResponse, PaginationMeta, Prescription } from '../../types';
import { formatDisplayDate, formatINR, formatSlotTime } from '../../utils/format';

export function PatientPrescriptionsPage() {
  const navigate = useNavigate();
  const { setPrescriptionItemsToCart } = useCart();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);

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

  const handleOrderPrescribed = (rx: Prescription) => {
    const orderable = rx.items.filter(
      (i) => i.medicine.isActive && i.medicine.stock > 0 && !i.medicine.isExpired
    );
    if (orderable.length === 0) {
      toast.error('None of the prescribed medicines are currently in stock.');
      return;
    }
    setPrescriptionItemsToCart(
      rx.id,
      orderable.map((i) => ({ medicine: i.medicine, quantity: i.quantity }))
    );
    toast.success(`Added ${orderable.length} prescribed item(s) to cart.`);
    navigate('/patient/pharmacy');
  };

  return (
    <DashboardLayout
      title="My Prescriptions"
      subtitle="View digital prescriptions, print/save as PDF, or order prescribed medicines"
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadPrescriptions(1);
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by doctor, medicine, or notes..."
                className="pl-10"
              />
            </div>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading your digital prescriptions..." />
        ) : prescriptions.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No prescriptions yet"
            description="Digital prescriptions created by your doctor after consultations will appear here."
          />
        ) : (
          <div className="space-y-4">
            {prescriptions.map((rx) => (
              <Card key={rx.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-800">
                        #RX-{rx.id}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500">
                        {formatDisplayDate(rx.appointment.appointmentDate)} (
                        {formatSlotTime(rx.appointment.slotTime)})
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {rx.doctor.name} — {rx.doctor.specialization}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {rx.doctor.qualifications} • Reason: {rx.appointment.reason}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedRx(rx)}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      View / Print PDF
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleOrderPrescribed(rx)}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Order Medicines
                    </Button>
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Medicine</th>
                        <th className="py-2 pr-4">Dose</th>
                        <th className="py-2 pr-4">Frequency</th>
                        <th className="py-2 pr-4">Duration</th>
                        <th className="py-2 pr-4">Qty</th>
                        <th className="py-2">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rx.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2.5 pr-4 font-medium text-slate-900">
                            {item.medicine.name}
                            <span className="ml-1.5 text-xs text-slate-500">
                              ({formatINR(item.medicine.price)})
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 text-slate-700">{item.dose}</td>
                          <td className="py-2.5 pr-4 text-slate-700">
                            {item.frequency}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-700">
                            {item.duration}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-700">
                            {item.quantity}
                          </td>
                          <td className="py-2.5">
                            {item.medicine.isExpired ? (
                              <StatusBadge status="EXPIRED" />
                            ) : item.medicine.stock === 0 ? (
                              <StatusBadge status="OUT_OF_STOCK" />
                            ) : item.medicine.stock < 10 ? (
                              <StatusBadge status="LOW_STOCK" />
                            ) : (
                              <StatusBadge status="IN_STOCK" />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {rx.notes && (
                  <div className="mt-3 rounded-lg bg-emerald-50/70 px-3.5 py-2.5 text-xs text-teal-950">
                    <strong>Medical Advice:</strong> {rx.notes}
                  </div>
                )}
              </Card>
            ))}

            <Pagination meta={pagination} onPageChange={(p) => setPage(p)} />
          </div>
        )}
      </div>

      {/* Print-Friendly Prescription Modal */}
      <Modal
        open={Boolean(selectedRx)}
        onClose={() => setSelectedRx(null)}
        title={`Digital Prescription #RX-${selectedRx?.id || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedRx && (
          <div className="space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-lg font-bold text-teal-900">
                  + MediCare Hospital & Pharmacy
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {selectedRx.doctor.name} ({selectedRx.doctor.qualifications})
                </p>
                <p className="text-xs text-slate-500">
                  {selectedRx.doctor.specialization}
                </p>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p>Rx ID: #RX-{selectedRx.id}</p>
                <p>
                  Date: {formatDisplayDate(selectedRx.appointment.appointmentDate)}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <strong>Patient:</strong> {selectedRx.patient.name} •{' '}
              {selectedRx.patient.age ?? '-'} yrs •{' '}
              {selectedRx.patient.gender ?? '-'} • Blood Group:{' '}
              {selectedRx.patient.bloodGroup ?? '-'}
            </div>

            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2">Medicine</th>
                  <th className="py-2">Dose</th>
                  <th className="py-2">Frequency</th>
                  <th className="py-2">Duration</th>
                  <th className="py-2">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedRx.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 font-medium text-slate-900">
                      {item.medicine.name}
                      {item.instructions && (
                        <span className="block text-xs font-normal text-slate-500">
                          {item.instructions}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5">{item.dose}</td>
                    <td className="py-2.5">{item.frequency}</td>
                    <td className="py-2.5">{item.duration}</td>
                    <td className="py-2.5">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selectedRx.notes && (
              <div className="rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
                <strong>Doctor’s Advice:</strong> {selectedRx.notes}
              </div>
            )}

            <div className="no-print flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSelectedRx(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
