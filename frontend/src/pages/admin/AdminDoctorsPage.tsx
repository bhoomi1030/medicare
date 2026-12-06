import React, { useEffect, useState } from 'react';
import { Plus, Search, Stethoscope } from 'lucide-react';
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
  Textarea,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { DoctorSummary, PaginatedResponse, PaginationMeta } from '../../types';
import { formatINR } from '../../utils/format';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DoctorSummary | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('doctor123');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [consultationFee, setConsultationFee] = useState('600');
  const [bio, setBio] = useState('');
  const [workingDays, setWorkingDays] = useState<string[]>([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [saving, setSaving] = useState(false);

  const loadDoctors = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<DoctorSummary>>(
        '/admin/doctors',
        {
          params: {
            page: targetPage,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }
      );
      setDoctors(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load doctors'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const openAdd = () => {
    setEditingDoc(null);
    setName('');
    setEmail('');
    setPassword('doctor123');
    setPhone('9811100099');
    setSpecialization('Cardiologist');
    setQualifications('MBBS, MD');
    setExperienceYears('8');
    setConsultationFee('700');
    setBio('');
    setWorkingDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    setStartTime('09:00');
    setEndTime('18:00');
    setModalOpen(true);
  };

  const openEdit = (doc: DoctorSummary) => {
    setEditingDoc(doc);
    setName(doc.name);
    setEmail(doc.email);
    setPhone(doc.phone);
    setSpecialization(doc.specialization);
    setQualifications(doc.qualifications);
    setExperienceYears(String(doc.experienceYears));
    setConsultationFee(String(doc.consultationFee));
    setBio(doc.bio);
    setWorkingDays(doc.timings?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    setStartTime(doc.timings?.startTime || '09:00');
    setEndTime(doc.timings?.endTime || '17:00');
    setModalOpen(true);
  };

  const toggleDay = (day: string) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (workingDays.length === 0) {
      toast.error('Select at least one working day.');
      return;
    }
    setSaving(true);
    try {
      const timings = {
        workingDays,
        startTime,
        endTime,
        slotDurationMinutes: 30,
      };
      if (editingDoc) {
        await api.put(`/admin/doctors/${editingDoc.id}`, {
          name: name.trim(),
          phone: phone.trim(),
          specialization: specialization.trim(),
          qualifications: qualifications.trim(),
          experienceYears: Number(experienceYears),
          consultationFee: Number(consultationFee),
          bio: bio.trim(),
          timings,
        });
        toast.success('Doctor updated!');
      } else {
        await api.post('/admin/doctors', {
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          specialization: specialization.trim(),
          qualifications: qualifications.trim(),
          experienceYears: Number(experienceYears),
          consultationFee: Number(consultationFee),
          bio: bio.trim(),
          timings,
        });
        toast.success('Doctor account created!');
      }
      setModalOpen(false);
      loadDoctors(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save doctor'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (docId: number) => {
    try {
      await api.patch(`/admin/doctors/${docId}/status`);
      toast.success('Doctor availability updated.');
      loadDoctors(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to toggle doctor status'));
    }
  };

  return (
    <DashboardLayout
      title="Manage Doctors"
      subtitle="Add, edit, or deactivate hospital doctors"
      actions={
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Doctor
        </Button>
      }
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadDoctors(1);
            }}
            className="flex flex-wrap gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctor name, email, or specialization..."
                className="pl-10"
              />
            </div>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading doctors..." />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="h-6 w-6" />}
            title="No doctors found"
            description="Add a doctor to get started."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Doctor</th>
                    <th className="px-5 py-3.5">Specialization</th>
                    <th className="px-5 py-3.5">Exp</th>
                    <th className="px-5 py-3.5">Fee</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctors.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{d.name}</p>
                        <p className="text-xs text-slate-500">
                          {d.email} • {d.phone}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-800">{d.specialization}</p>
                        <p className="text-xs text-slate-500">{d.qualifications}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {d.experienceYears} yrs
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {formatINR(d.consultationFee)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          status={d.isAvailable && d.isActive ? 'ACTIVE' : 'INACTIVE'}
                        />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(d)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant={d.isAvailable ? 'ghost' : 'secondary'}
                            onClick={() => handleToggleStatus(d.id)}
                          >
                            {d.isAvailable ? 'Deactivate' : 'Activate'}
                          </Button>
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDoc ? `Edit ${editingDoc.name}` : 'Create Doctor Account'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Full Name *
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Phone (10 digits) *
              </label>
              <Input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          {!editingDoc && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email *
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Initial Password *
                </label>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Specialization *
              </label>
              <Input
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Qualifications *
              </label>
              <Input
                required
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Experience (yrs)
              </label>
              <Input
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Fee (₹)
              </label>
              <Input
                type="number"
                min={0}
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Start Time
              </label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                End Time
              </label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Working Days
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((day) => {
                const active = workingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      active
                        ? 'bg-teal-800 text-white'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Bio
            </label>
            <Textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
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
              {saving ? 'Saving...' : 'Save Doctor'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
