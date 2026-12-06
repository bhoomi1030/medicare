import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, LoadingSpinner, Textarea } from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { Appointment, DoctorSummary, SlotOption } from '../../types';
import {
  formatDisplayDate,
  formatINR,
  formatSlotTime,
  getTodayInputDate,
} from '../../utils/format';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_HEADERS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toDateStr(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function BookAppointmentPage() {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState<DoctorSummary | null>(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);

  const todayStr = getTodayInputDate();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [workingDay, setWorkingDay] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [booking, setBooking] = useState(false);
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);

  useEffect(() => {
    const loadDoc = async () => {
      setLoadingDoctor(true);
      try {
        const res = await api.get<{ doctor: DoctorSummary }>(`/doctors/${doctorId}`);
        setDoctor(res.data.doctor);
        if (res.data.doctor.nextAvailableSlot?.date) {
          const nextD = res.data.doctor.nextAvailableSlot.date;
          setSelectedDate(nextD);
          const dt = new Date(`${nextD}T00:00:00`);
          setViewYear(dt.getFullYear());
          setViewMonth(dt.getMonth());
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Doctor not found or unavailable'));
      } finally {
        setLoadingDoctor(false);
      }
    };
    loadDoc();
  }, [doctorId]);

  const fetchSlots = async (dateStr: string) => {
    setLoadingSlots(true);
    setSelectedSlot('');
    try {
      const res = await api.get<{
        workingDay: boolean;
        slots: SlotOption[];
      }>(`/doctors/${doctorId}/slots`, { params: { date: dateStr } });
      setWorkingDay(res.data.workingDay);
      setSlots(res.data.slots);
    } catch (err) {
      setSlots([]);
      setWorkingDay(false);
      toast.error(getApiErrorMessage(err, 'Could not load slots for selected date'));
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (doctor && selectedDate) {
      fetchSlots(selectedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor?.id, selectedDate]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first grid offset (0..6)
    const jsDay = firstDayOfMonth.getDay();
    const leadingBlanks = jsDay === 0 ? 6 : jsDay - 1;

    const cells: Array<{ day: number | null; dateStr: string }> = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ day: null, dateStr: '' });
    }
    for (let d = 1; d <= totalDays; d++) {
      cells.push({ day: d, dateStr: toDateStr(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const isDateDisabled = (dateStr: string): boolean => {
    if (!dateStr || dateStr < todayStr) return true;
    if (!doctor) return true;
    const dt = new Date(`${dateStr}T00:00:00`);
    const dayName = DAY_NAMES[dt.getDay()];
    return !doctor.timings.workingDays.includes(dayName);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) {
      toast.error('Please pick a date and an available time slot.');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Please enter your symptoms or reason for visit.');
      return;
    }
    setBooking(true);
    try {
      const res = await api.post<{ appointment: Appointment }>('/appointments', {
        doctorId: Number(doctorId),
        appointmentDate: selectedDate,
        slotTime: selectedSlot,
        reason: reason.trim(),
      });
      setConfirmedAppt(res.data.appointment);
      toast.success('Appointment confirmed!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Booking failed'));
      fetchSlots(selectedDate);
    } finally {
      setBooking(false);
    }
  };

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  if (loadingDoctor) {
    return (
      <DashboardLayout title="Book Appointment">
        <LoadingSpinner label="Loading doctor schedule..." />
      </DashboardLayout>
    );
  }

  if (!doctor) {
    return (
      <DashboardLayout title="Book Appointment">
        <Card className="p-8 text-center">
          <p className="text-slate-600">Doctor unavailable.</p>
          <Link to="/patient/doctors" className="mt-4 inline-block">
            <Button size="sm">Back to Find Doctors</Button>
          </Link>
        </Card>
      </DashboardLayout>
    );
  }

  if (confirmedAppt) {
    return (
      <DashboardLayout
        title="Appointment Confirmed"
        subtitle="Your live slot has been reserved in the hospital schedule"
      >
        <Card className="mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            Booking Confirmed!
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Appointment ID: <strong className="text-teal-900">#APT-{confirmedAppt.id}</strong>
          </p>

          <div className="mt-6 space-y-2.5 rounded-xl bg-slate-50 p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor</span>
              <span className="font-semibold text-slate-900">
                {confirmedAppt.doctor.name} ({confirmedAppt.doctor.specialization})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date & Slot</span>
              <span className="font-semibold text-teal-800">
                {formatDisplayDate(confirmedAppt.appointmentDate)} at{' '}
                {formatSlotTime(confirmedAppt.slotTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Consultation Fee</span>
              <span className="font-semibold text-slate-900">
                {formatINR(confirmedAppt.doctor.consultationFee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Reason</span>
              <span className="font-medium text-slate-800">{confirmedAppt.reason}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate('/patient/appointments')}>
              View My Appointments
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/patient/dashboard')}
            >
              Back to Dashboard
            </Button>
          </div>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={`Book Appointment — ${doctor.name}`}
      subtitle={`${doctor.specialization} • Live slots fetched from database`}
      actions={
        <Link to={`/patient/doctors/${doctor.id}`}>
          <Button variant="outline" size="sm">
            View Profile
          </Button>
        </Link>
      }
    >
      <form onSubmit={handleConfirmBooking} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Calendar Picker */}
          <Card className="p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{monthLabel}</h2>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-400">
              {WEEKDAY_HEADERS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                if (!cell.day) return <div key={`blank-${idx}`} />;
                const disabled = isDateDisabled(cell.dateStr);
                const selected = cell.dateStr === selectedDate;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`flex h-10 items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                      selected
                        ? 'bg-teal-900 text-white shadow-sm'
                        : disabled
                          ? 'cursor-not-allowed bg-slate-50 text-slate-300 line-through'
                          : 'bg-white text-slate-800 hover:bg-teal-50 hover:text-teal-900 border border-slate-100'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-900" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                Past / Weekly Off ({DAY_NAMES.filter((d) => !doctor.timings.workingDays.includes(d)).join(', ') || 'None'})
              </span>
            </div>
          </Card>

          {/* Time Slots + Reason */}
          <Card className="p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-teal-700" />
                <h2 className="text-base font-bold text-slate-900">
                  Available Slots — {formatDisplayDate(selectedDate)}
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                {doctor.timings.slotDurationMinutes} min consultation
              </span>
            </div>

            {loadingSlots ? (
              <LoadingSpinner label="Checking live slot availability..." />
            ) : !workingDay ? (
              <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                Dr. {doctor.name.replace(/^Dr\.\s+/i, '')} does not consult on this day. Please pick another date.
              </div>
            ) : slots.length === 0 ? (
              <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                No slots configured for this day.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {slots.map((slot) => {
                  const isSelected = selectedSlot === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot.time)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                        isSelected
                          ? 'border-teal-900 bg-teal-900 text-white shadow-sm'
                          : slot.available
                            ? 'border-emerald-200 bg-emerald-50/40 text-teal-900 hover:border-teal-700 hover:bg-emerald-50'
                            : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatSlotTime(slot.time)}</span>
                      {!slot.available && (
                        <span className="text-[10px] uppercase">
                          ({slot.reason === 'BOOKED' ? 'Booked' : 'Past'})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Reason for Visit / Symptoms *
              </label>
              <Textarea
                rows={3}
                placeholder="e.g. Chest discomfort since 2 days, routine BP checkup..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </Card>
        </div>

        {/* Summary Bar */}
        <Card className="flex flex-wrap items-center justify-between gap-4 bg-teal-950 p-5 text-white">
          <div>
            <p className="text-sm font-semibold">
              Summary: {doctor.name} • {formatDisplayDate(selectedDate)}
              {selectedSlot ? ` • ${formatSlotTime(selectedSlot)}` : ''} •{' '}
              {formatINR(doctor.consultationFee)}
            </p>
            <p className="mt-0.5 text-xs text-teal-300">
              Live database lock prevents double-booking once confirmed.
            </p>
          </div>
          <Button
            type="submit"
            disabled={booking || !selectedSlot}
            className="bg-emerald-500 text-teal-950 hover:bg-emerald-400"
            size="lg"
          >
            {booking ? 'Confirming...' : 'Confirm Booking'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      </form>
    </DashboardLayout>
  );
}
