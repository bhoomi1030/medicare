import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Plus, Search, Trash2 } from 'lucide-react';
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
  Textarea,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import {
  Appointment,
  Medicine,
  PaginatedResponse,
  PaginationMeta,
  Prescription,
} from '../../types';
import { formatDisplayDate, formatINR, formatSlotTime } from '../../utils/format';

interface DraftRxItem {
  medicineId: string;
  dose: string;
  frequency: string;
  duration: string;
  quantity: string;
  instructions: string;
}

export function DoctorPrescriptionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialApptParam = searchParams.get('appointmentId');

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRxId, setEditingRxId] = useState<number | null>(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [notes, setNotes] = useState('');
  const [medSearch, setMedSearch] = useState('');
  const [items, setItems] = useState<DraftRxItem[]>([
    {
      medicineId: '',
      dose: '1 tablet',
      frequency: 'Twice daily',
      duration: '5 days',
      quantity: '10',
      instructions: '',
    },
  ]);
  const [saving, setSaving] = useState(false);

  const loadData = async (targetPage = page) => {
    setLoading(true);
    try {
      const [rxRes, apptRes, medRes] = await Promise.all([
        api.get<PaginatedResponse<Prescription>>('/prescriptions', {
          params: {
            page: targetPage,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        api.get<PaginatedResponse<Appointment>>('/appointments?limit=50'),
        api.get<PaginatedResponse<Medicine>>('/medicines?limit=100'),
      ]);
      setPrescriptions(rxRes.data.data);
      setPagination(rxRes.data.pagination);
      setAppointments(
        apptRes.data.data.filter(
          (a) => a.status === 'CONFIRMED' || a.status === 'COMPLETED'
        )
      );
      setMedicines(medRes.data.data);

      // If opened via ?appointmentId=..., auto-open editor for create or edit
      if (initialApptParam) {
        const apptIdNum = Number(initialApptParam);
        const existingRx = rxRes.data.data.find(
          (r) => r.appointmentId === apptIdNum
        );
        if (existingRx) {
          openEditModal(existingRx);
        } else {
          openNewModal(String(apptIdNum), medRes.data.data);
        }
        setSearchParams({}, { replace: true });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load prescriptions'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const openNewModal = (apptId = '', medList = medicines) => {
    setEditingRxId(null);
    const eligible = appointments.filter((a) => !a.hasPrescription);
    setSelectedAppointmentId(apptId || (eligible[0] ? String(eligible[0].id) : ''));
    setNotes('');
    setItems([
      {
        medicineId: medList[0] ? String(medList[0].id) : '',
        dose: '1 tablet',
        frequency: 'Twice daily',
        duration: '5 days',
        quantity: '10',
        instructions: 'After meals',
      },
    ]);
    setEditorOpen(true);
  };

  const openEditModal = (rx: Prescription) => {
    setEditingRxId(rx.id);
    setSelectedAppointmentId(String(rx.appointmentId));
    setNotes(rx.notes);
    setItems(
      rx.items.map((item) => ({
        medicineId: String(item.medicineId),
        dose: item.dose,
        frequency: item.frequency,
        duration: item.duration,
        quantity: String(item.quantity),
        instructions: item.instructions || '',
      }))
    );
    setEditorOpen(true);
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        medicineId: medicines[0] ? String(medicines[0].id) : '',
        dose: '1 tablet',
        frequency: 'Once daily',
        duration: '5 days',
        quantity: '5',
        instructions: '',
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateItemField = (
    index: number,
    field: keyof DraftRxItem,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRxId && !selectedAppointmentId) {
      toast.error('Please select an appointment.');
      return;
    }
    const parsedItems = items.map((i) => ({
      medicineId: Number(i.medicineId),
      dose: i.dose.trim(),
      frequency: i.frequency.trim(),
      duration: i.duration.trim(),
      quantity: Number(i.quantity),
      ...(i.instructions.trim() ? { instructions: i.instructions.trim() } : {}),
    }));

    if (parsedItems.some((i) => !i.medicineId || !i.dose || i.quantity < 1)) {
      toast.error('Complete all medicine fields with quantity >= 1.');
      return;
    }

    setSaving(true);
    try {
      if (editingRxId) {
        await api.put(`/prescriptions/${editingRxId}`, {
          notes: notes.trim(),
          items: parsedItems,
        });
        toast.success('Prescription updated!');
      } else {
        await api.post('/prescriptions', {
          appointmentId: Number(selectedAppointmentId),
          notes: notes.trim(),
          items: parsedItems,
        });
        toast.success('Prescription saved & visit marked completed!');
      }
      setEditorOpen(false);
      loadData(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save prescription'));
    } finally {
      setSaving(false);
    }
  };

  const filteredMeds = medicines.filter((m) =>
    medSearch.trim()
      ? m.name.toLowerCase().includes(medSearch.toLowerCase()) ||
        m.category.toLowerCase().includes(medSearch.toLowerCase())
      : true
  );

  const eligibleAppointmentsWithoutRx = appointments.filter(
    (a) => !a.hasPrescription
  );

  return (
    <DashboardLayout
      title="Digital Prescriptions"
      subtitle="Create and edit patient prescriptions linked to consultations"
      actions={
        <Button size="sm" onClick={() => openNewModal()}>
          <Plus className="h-4 w-4" />
          Write Prescription
        </Button>
      }
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadData(1);
            }}
            className="flex flex-wrap gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by patient name or medicine..."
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
            title="No prescriptions written yet"
            description="Write a prescription for any of your confirmed or completed appointments."
            action={
              <Button size="sm" onClick={() => openNewModal()}>
                Write Prescription
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {prescriptions.map((rx) => (
              <Card key={rx.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      #RX-{rx.id} — {rx.patient.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Visit: {formatDisplayDate(rx.appointment.appointmentDate)}{' '}
                      ({formatSlotTime(rx.appointment.slotTime)}) •{' '}
                      {rx.appointment.reason}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(rx)}
                  >
                    Edit Prescription
                  </Button>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {rx.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <p className="font-semibold text-slate-900">
                        {item.medicine.name}
                      </p>
                      <p className="mt-0.5 text-slate-600">
                        {item.dose} • {item.frequency} • {item.duration} (Qty:{' '}
                        {item.quantity})
                      </p>
                    </div>
                  ))}
                </div>
                {rx.notes && (
                  <p className="mt-3 text-xs text-teal-900">
                    <strong>Advice:</strong> {rx.notes}
                  </p>
                )}
              </Card>
            ))}
            <Pagination meta={pagination} onPageChange={(p) => setPage(p)} />
          </div>
        )}
      </div>

      {/* Prescription Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingRxId ? `Edit Prescription #RX-${editingRxId}` : 'Write New Digital Prescription'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSavePrescription} className="space-y-5">
          {!editingRxId && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Select Eligible Appointment *
              </label>
              <Select
                value={selectedAppointmentId}
                onChange={(e) => setSelectedAppointmentId(e.target.value)}
              >
                <option value="">Select appointment...</option>
                {eligibleAppointmentsWithoutRx.map((a) => (
                  <option key={a.id} value={a.id}>
                    #APT-{a.id} — {a.patient.name} ({formatDisplayDate(a.appointmentDate)}{' '}
                    {formatSlotTime(a.slotTime)}) — {a.reason}
                  </option>
                ))}
              </Select>
              {eligibleAppointmentsWithoutRx.length === 0 && (
                <p className="mt-1 text-xs text-amber-700">
                  All your active appointments already have prescriptions.
                </p>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold text-slate-800">
                Prescribed Medicines
              </label>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Filter medicine list..."
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  className="w-48 py-1 text-xs"
                />
                <Button type="button" size="sm" variant="secondary" onClick={addItemRow}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Medicine
                </Button>
              </div>
            </div>

            {items.map((row, idx) => (
              <div
                key={idx}
                className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Medicine
                  </label>
                  <Select
                    value={row.medicineId}
                    onChange={(e) =>
                      updateItemField(idx, 'medicineId', e.target.value)
                    }
                  >
                    <option value="">Select medicine...</option>
                    {filteredMeds.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({formatINR(m.price)} • stock: {m.stock})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Dose
                  </label>
                  <Input
                    value={row.dose}
                    onChange={(e) => updateItemField(idx, 'dose', e.target.value)}
                    placeholder="1 tab"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Frequency
                  </label>
                  <Input
                    value={row.frequency}
                    onChange={(e) =>
                      updateItemField(idx, 'frequency', e.target.value)
                    }
                    placeholder="Twice daily"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Duration
                  </label>
                  <Input
                    value={row.duration}
                    onChange={(e) =>
                      updateItemField(idx, 'duration', e.target.value)
                    }
                    placeholder="5 days"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Qty
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(e) =>
                      updateItemField(idx, 'quantity', e.target.value)
                    }
                  />
                </div>
                <div className="flex items-end justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    disabled={items.length === 1}
                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="sm:col-span-12">
                  <Input
                    value={row.instructions}
                    onChange={(e) =>
                      updateItemField(idx, 'instructions', e.target.value)
                    }
                    placeholder="Instructions (e.g. Take after breakfast)"
                    className="text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Medical Advice & Follow-up Notes
            </label>
            <Textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Drink warm water. Review after 5 days with CBC report."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditorOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Prescription'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
