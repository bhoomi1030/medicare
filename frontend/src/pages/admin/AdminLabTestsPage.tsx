import React, { useEffect, useState } from 'react';
import { FlaskConical, Plus, Search } from 'lucide-react';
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
  Textarea,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import {
  LabBooking,
  LabBookingStatus,
  LabTest,
  PaginatedResponse,
  PaginationMeta,
} from '../../types';
import { formatDisplayDate, formatINR } from '../../utils/format';

export function AdminLabTestsPage() {
  const [tab, setTab] = useState<'bookings' | 'catalog'>('bookings');
  const [bookings, setBookings] = useState<LabBooking[]>([]);
  const [bookingsMeta, setBookingsMeta] = useState<PaginationMeta | null>(null);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Update booking status modal
  const [editingBooking, setEditingBooking] = useState<LabBooking | null>(null);
  const [newStatus, setNewStatus] = useState<LabBookingStatus>('BOOKED');
  const [reportNotes, setReportNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Add test modal
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testName, setTestName] = useState('');
  const [testDesc, setTestDesc] = useState('');
  const [testPrice, setTestPrice] = useState('500');
  const [testHours, setTestHours] = useState('24');
  const [savingTest, setSavingTest] = useState(false);

  const loadBookings = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<LabBooking>>('/lab-bookings', {
        params: {
          page: targetPage,
          limit: 10,
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setBookings(res.data.data);
      setBookingsMeta(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load lab bookings'));
    } finally {
      setLoading(false);
    }
  };

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<LabTest>>(
        '/lab-tests?limit=50&includeInactive=true'
      );
      setTests(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load lab catalog'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'bookings') loadBookings(page);
    else loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  const openStatusModal = (b: LabBooking) => {
    setEditingBooking(b);
    setNewStatus(b.status);
    setReportNotes(b.reportNotes || '');
  };

  const handleSaveBookingStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    setSavingStatus(true);
    try {
      await api.patch(`/lab-bookings/${editingBooking.id}/status`, {
        status: newStatus,
        ...(reportNotes.trim() ? { reportNotes: reportNotes.trim() } : {}),
      });
      toast.success('Lab booking status updated!');
      setEditingBooking(null);
      loadBookings(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status'));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTest(true);
    try {
      await api.post('/lab-tests', {
        name: testName.trim(),
        description: testDesc.trim(),
        price: Number(testPrice),
        turnaroundHours: Number(testHours),
      });
      toast.success('Lab test added!');
      setTestModalOpen(false);
      setTestName('');
      setTestDesc('');
      loadCatalog();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create lab test'));
    } finally {
      setSavingTest(false);
    }
  };

  return (
    <DashboardLayout
      title="Laboratory Management"
      subtitle="Manage diagnostic test catalog and update sample & report statuses"
      actions={
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={tab === 'bookings' ? 'primary' : 'outline'}
            onClick={() => setTab('bookings')}
          >
            Lab Bookings
          </Button>
          <Button
            size="sm"
            variant={tab === 'catalog' ? 'primary' : 'outline'}
            onClick={() => setTab('catalog')}
          >
            Test Catalog
          </Button>
          <Button size="sm" onClick={() => setTestModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Test
          </Button>
        </div>
      }
    >
      {tab === 'bookings' ? (
        <div className="space-y-5">
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                loadBookings(1);
              }}
              className="flex flex-wrap gap-3"
            >
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search patient or test name..."
                  className="pl-10"
                />
              </div>
              <Button type="submit" size="sm">
                Search
              </Button>
            </form>
          </Card>

          {loading ? (
            <LoadingSpinner label="Loading lab bookings..." />
          ) : bookings.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="h-6 w-6" />}
              title="No lab bookings found"
              description="Booked diagnostic tests will appear here."
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Booking</th>
                      <th className="px-5 py-3.5">Patient</th>
                      <th className="px-5 py-3.5">Test</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                          #LAB-{b.id}
                        </td>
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
                        <td className="px-5 py-3.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openStatusModal(b)}
                          >
                            Update Status
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 pb-4">
                <Pagination meta={bookingsMeta} onPageChange={(p) => setPage(p)} />
              </div>
            </Card>
          )}
        </div>
      ) : loading ? (
        <LoadingSpinner label="Loading test catalog..." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tests.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex justify-between">
                <h3 className="font-bold text-slate-900">{t.name}</h3>
                <span className="font-bold text-teal-800">
                  {formatINR(t.price)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">{t.description}</p>
              <p className="mt-3 text-xs text-slate-600">
                Turnaround: {t.turnaroundHours} hrs
              </p>
            </Card>
          ))}
        </div>
      )}

      {/* Update Status Modal */}
      <Modal
        open={Boolean(editingBooking)}
        onClose={() => setEditingBooking(null)}
        title={`Update Lab Booking #LAB-${editingBooking?.id || ''}`}
      >
        <form onSubmit={handleSaveBookingStatus} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Status
            </label>
            <Select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as LabBookingStatus)}
            >
              <option value="BOOKED">BOOKED</option>
              <option value="SAMPLE_COLLECTED">SAMPLE COLLECTED</option>
              <option value="REPORT_READY">REPORT READY</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Report Findings / Notes
            </label>
            <Textarea
              rows={3}
              value={reportNotes}
              onChange={(e) => setReportNotes(e.target.value)}
              placeholder="Enter test observations and reference ranges..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingBooking(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingStatus}>
              {savingStatus ? 'Updating...' : 'Save Status'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Test Modal */}
      <Modal
        open={testModalOpen}
        onClose={() => setTestModalOpen(false)}
        title="Add New Laboratory Test"
      >
        <form onSubmit={handleCreateTest} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Test Name *
            </label>
            <Input
              required
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Description
            </label>
            <Textarea
              rows={2}
              value={testDesc}
              onChange={(e) => setTestDesc(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Price (₹) *
              </label>
              <Input
                type="number"
                min={0}
                required
                value={testPrice}
                onChange={(e) => setTestPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Turnaround Hours *
              </label>
              <Input
                type="number"
                min={1}
                required
                value={testHours}
                onChange={(e) => setTestHours(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTestModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingTest}>
              {savingTest ? 'Creating...' : 'Create Test'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
