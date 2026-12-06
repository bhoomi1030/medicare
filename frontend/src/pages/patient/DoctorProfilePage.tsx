import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  Calendar,
  Clock,
  MessageSquare,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  Input,
  LoadingSpinner,
  Select,
  Textarea,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { Appointment, DoctorSummary, PaginatedResponse } from '../../types';
import {
  formatDisplayDate,
  formatINR,
  formatSlotTime,
  getInitials,
} from '../../utils/format';

export function DoctorProfilePage() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState<DoctorSummary | null>(null);
  const [eligibleAppts, setEligibleAppts] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const [appointmentId, setAppointmentId] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [docRes, apptsRes] = await Promise.all([
        api.get<{ doctor: DoctorSummary }>(`/doctors/${id}`),
        api.get<PaginatedResponse<Appointment>>('/appointments?status=COMPLETED&limit=50'),
      ]);
      setDoctor(docRes.data.doctor);
      const completedWithDoc = apptsRes.data.data.filter(
        (a) => a.doctorId === Number(id) && !a.hasReview
      );
      setEligibleAppts(completedWithDoc);
      if (completedWithDoc[0]) {
        setAppointmentId(String(completedWithDoc[0].id));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load doctor profile'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointmentId || !comment.trim()) {
      toast.error('Select a completed appointment and write a comment.');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post(`/doctors/${id}/reviews`, {
        appointmentId: Number(appointmentId),
        rating: Number(rating),
        comment: comment.trim(),
      });
      toast.success('Thank you for your review!');
      setComment('');
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit review'));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <DashboardLayout
      title={doctor ? doctor.name : 'Doctor Profile'}
      subtitle={doctor ? `${doctor.specialization} • ${doctor.qualifications}` : ''}
      actions={
        doctor && (
          <Link to={`/patient/book/${doctor.id}`}>
            <Button size="sm">
              <Calendar className="h-4 w-4" />
              Book Appointment
            </Button>
          </Link>
        )
      }
    >
      {loading || !doctor ? (
        <LoadingSpinner label="Loading doctor profile..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="p-6">
              <div className="flex flex-wrap items-start gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-teal-900 text-2xl font-bold text-white">
                  {getInitials(doctor.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">
                      {doctor.name}
                    </h2>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                      Verified Doctor
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-teal-800">
                    {doctor.specialization}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {doctor.qualifications}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-teal-700" />
                      {doctor.experienceYears} years experience
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                      {doctor.rating.toFixed(1)} ({doctor.reviews?.length || 0} reviews)
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3 text-right">
                  <p className="text-xs text-slate-500">Consultation Fee</p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatINR(doctor.consultationFee)}
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">About</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {doctor.bio || 'Experienced specialist dedicated to patient-first clinical care.'}
                </p>
              </div>
            </Card>

            {/* Reviews */}
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-teal-700" />
                <h3 className="text-base font-semibold text-slate-900">
                  Patient Reviews ({doctor.reviews?.length || 0})
                </h3>
              </div>

              {doctor.reviews && doctor.reviews.length > 0 ? (
                <div className="mt-4 space-y-4">
                  {doctor.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-900">
                          {rev.patientName}
                        </p>
                        <div className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {rev.rating}.0
                        </div>
                      </div>
                      <p className="mt-1.5 text-sm text-slate-600">
                        {rev.comment}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-400">
                        {formatDisplayDate(rev.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No reviews yet.</p>
              )}

              {eligibleAppts.length > 0 && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mt-6 space-y-3 border-t border-slate-100 pt-5"
                >
                  <h4 className="text-sm font-semibold text-slate-900">
                    Leave a Review for Your Completed Visit
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select
                      value={appointmentId}
                      onChange={(e) => setAppointmentId(e.target.value)}
                    >
                      {eligibleAppts.map((a) => (
                        <option key={a.id} value={a.id}>
                          Visit on {formatDisplayDate(a.appointmentDate)} ({formatSlotTime(a.slotTime)})
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={rating}
                      onChange={(e) => setRating(e.target.value)}
                    >
                      <option value="5">5 Stars — Excellent</option>
                      <option value="4">4 Stars — Very Good</option>
                      <option value="3">3 Stars — Good</option>
                      <option value="2">2 Stars — Fair</option>
                      <option value="1">1 Star — Poor</option>
                    </Select>
                  </div>
                  <Textarea
                    rows={3}
                    placeholder="Share your consultation experience..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <Button type="submit" size="sm" disabled={submittingReview}>
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </Button>
                </form>
              )}
            </Card>
          </div>

          {/* Right Schedule Card */}
          <div className="space-y-6 lg:col-span-4">
            <Card className="p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Clinic Timings & Availability
              </h3>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-teal-700" />
                  <div>
                    <p className="font-medium text-slate-800">Working Days</p>
                    <p className="text-slate-600">
                      {doctor.timings.workingDays.join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 text-teal-700" />
                  <div>
                    <p className="font-medium text-slate-800">Consultation Hours</p>
                    <p className="text-slate-600">
                      {formatSlotTime(doctor.timings.startTime)} –{' '}
                      {formatSlotTime(doctor.timings.endTime)}
                    </p>
                    {doctor.timings.breakStart && doctor.timings.breakEnd && (
                      <p className="text-xs text-slate-400">
                        Break: {formatSlotTime(doctor.timings.breakStart)} –{' '}
                        {formatSlotTime(doctor.timings.breakEnd)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {doctor.nextAvailableSlot && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-teal-950">
                  Next available slot:{' '}
                  <strong>
                    {formatDisplayDate(doctor.nextAvailableSlot.date)} at{' '}
                    {formatSlotTime(doctor.nextAvailableSlot.slotTime)}
                  </strong>
                </div>
              )}

              <Link to={`/patient/book/${doctor.id}`} className="mt-5 block">
                <Button className="w-full" size="lg">
                  Book Appointment Now
                </Button>
              </Link>
              <Link to="/patient/doctors" className="mt-2 block">
                <Button variant="ghost" className="w-full" size="sm">
                  Back to Doctor Search
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
