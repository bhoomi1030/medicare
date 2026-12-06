import React, { useEffect, useState } from 'react';
import { Clock, FlaskConical, Printer } from 'lucide-react';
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
import { api, getApiErrorMessage } from '../../services/api';
import {
  LabBooking,
  LabTest,
  PaginatedResponse,
  PaginationMeta,
} from '../../types';
import {
  formatDisplayDate,
  formatINR,
  getTodayInputDate,
} from '../../utils/format';

export function PatientLabTestsPage() {
  const [tab, setTab] = useState<'tests' | 'bookings'>('tests');
  const [tests, setTests] = useState<LabTest[]>([]);
  const [bookings, setBookings] = useState<LabBooking[]>([]);
  const [bookingsMeta, setBookingsMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [bookingTest, setBookingTest] = useState<LabTest | null>(null);
  const [bookingDate, setBookingDate] = useState(getTodayInputDate());
  const [submitting, setSubmitting] = useState(false);
  const [reportBooking, setReportBooking] = useState<LabBooking | null>(null);

  const loadTests = async () => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<LabTest>>('/lab-tests?limit=50');
      setTests(res.data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch lab tests'));
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<LabBooking>>('/lab-bookings', {
        params: { page: targetPage, limit: 10 },
      });
      setBookings(res.data.data);
      setBookingsMeta(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch lab bookings'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'tests') loadTests();
    else loadBookings(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  const handleBookTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTest) return;
    setSubmitting(true);
    try {
      await api.post('/lab-bookings', {
        labTestId: bookingTest.id,
        bookingDate,
      });
      toast.success(`Booked ${bookingTest.name}!`);
      setBookingTest(null);
      setTab('bookings');
      loadBookings(1);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not book lab test'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Laboratory Tests"
      subtitle="Book diagnostic tests, track sample status, and download reports"
      actions={
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={tab === 'tests' ? 'primary' : 'outline'}
            onClick={() => setTab('tests')}
          >
            Available Tests
          </Button>
          <Button
            size="sm"
            variant={tab === 'bookings' ? 'primary' : 'outline'}
            onClick={() => setTab('bookings')}
          >
            My Lab Bookings
          </Button>
        </div>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading laboratory information..." />
      ) : tab === 'tests' ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tests.map((test) => (
            <Card key={test.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <span className="text-base font-bold text-slate-900">
                    {formatINR(test.price)}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  {test.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {test.description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  Report in {test.turnaroundHours} hrs
                </span>
                <Button size="sm" onClick={() => setBookingTest(test)}>
                  Book Test
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-6 w-6" />}
          title="No lab bookings yet"
          description="Book a diagnostic test from our catalog."
          action={
            <Button size="sm" onClick={() => setTab('tests')}>
              Browse Lab Tests
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Booking ID</th>
                  <th className="px-5 py-3.5">Test Name</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                      #LAB-{b.id}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {b.labTest.name}
                      {b.doctorName && (
                        <span className="block text-xs font-normal text-slate-500">
                          Ordered by {b.doctorName}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {formatDisplayDate(b.bookingDate)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-800">
                      {formatINR(b.labTest.price)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {b.status === 'REPORT_READY' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setReportBooking(b)}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Download Report
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          In progress
                        </span>
                      )}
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

      {/* Book Lab Test Modal */}
      <Modal
        open={Boolean(bookingTest)}
        onClose={() => setBookingTest(null)}
        title={`Book Lab Test — ${bookingTest?.name || ''}`}
      >
        {bookingTest && (
          <form onSubmit={handleBookTest} className="space-y-4">
            <p className="text-sm text-slate-600">{bookingTest.description}</p>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              Fee: <strong>{formatINR(bookingTest.price)}</strong> • Turnaround:{' '}
              <strong>{bookingTest.turnaroundHours} hours</strong>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Preferred Sample Collection Date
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
                onClick={() => setBookingTest(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Booking...' : 'Confirm Lab Booking'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Lab Report Modal */}
      <Modal
        open={Boolean(reportBooking)}
        onClose={() => setReportBooking(null)}
        title={`Diagnostic Lab Report #LAB-${reportBooking?.id || ''}`}
        maxWidth="max-w-xl"
      >
        {reportBooking && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <p className="text-lg font-bold text-teal-900">
                + MediCare Diagnostic Laboratory
              </p>
              <p className="text-xs text-slate-500">
                Test Date: {formatDisplayDate(reportBooking.bookingDate)} • Status:{' '}
                {reportBooking.status}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <strong>Patient:</strong> {reportBooking.patient.name} •{' '}
              {reportBooking.patient.age ?? '-'} yrs •{' '}
              {reportBooking.patient.gender ?? '-'} • Blood Group:{' '}
              {reportBooking.patient.bloodGroup ?? '-'}
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                {reportBooking.labTest.name}
              </h4>
              <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-slate-800">
                {reportBooking.reportNotes ||
                  'Test completed within normal clinical parameters.'}
              </p>
            </div>
            <div className="no-print flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReportBooking(null)}>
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
