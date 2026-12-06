import React, { useEffect, useState } from 'react';
import { Plus, Search, Users } from 'lucide-react';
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
import { PaginatedResponse, PaginationMeta } from '../../types';

interface AdminPatientRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  age: number | null;
  gender: string | null;
  bloodGroup: string | null;
  address: string | null;
  appointmentCount: number;
  orderCount: number;
}

export function AdminPatientsPage() {
  const [patients, setPatients] = useState<AdminPatientRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPatientRow | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('patient123');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Female');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  const loadPatients = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<AdminPatientRow>>(
        '/admin/patients',
        {
          params: {
            page: targetPage,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }
      );
      setPatients(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch patients'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setPassword('patient123');
    setPhone('');
    setAge('30');
    setGender('Female');
    setBloodGroup('O+');
    setAddress('');
    setModalOpen(true);
  };

  const openEdit = (p: AdminPatientRow) => {
    setEditing(p);
    setName(p.name);
    setEmail(p.email);
    setPhone(p.phone);
    setAge(p.age ? String(p.age) : '');
    setGender(p.gender || 'Female');
    setBloodGroup(p.bloodGroup || '');
    setAddress(p.address || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/patients/${editing.id}`, {
          name: name.trim(),
          phone: phone.trim(),
          age: age ? Number(age) : null,
          gender,
          bloodGroup: bloodGroup || null,
          address: address.trim() || null,
        });
        toast.success('Patient updated!');
      } else {
        await api.post('/admin/patients', {
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          ...(age ? { age: Number(age) } : {}),
          gender,
          ...(bloodGroup ? { bloodGroup } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
        });
        toast.success('Patient created!');
      }
      setModalOpen(false);
      loadPatients(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save patient'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await api.patch(`/admin/patients/${id}/status`);
      toast.success('Patient status updated.');
      loadPatients(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Status update failed'));
    }
  };

  return (
    <DashboardLayout
      title="Manage Patients"
      subtitle="View, create, update, or deactivate patient accounts"
      actions={
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Patient
        </Button>
      }
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadPatients(1);
            }}
            className="flex flex-wrap gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient name, email, phone, or blood group..."
                className="pl-10"
              />
            </div>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading patients..." />
        ) : patients.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No patients found"
            description="No patients match your search."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Patient</th>
                    <th className="px-5 py-3.5">Demographics</th>
                    <th className="px-5 py-3.5">Activity</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.email} • {p.phone}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700">
                        {p.age ? `${p.age}y` : '-'} • {p.gender || '-'} •{' '}
                        <strong>{p.bloodGroup || '-'}</strong>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {p.appointmentCount} visits • {p.orderCount} orders
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(p)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant={p.isActive ? 'ghost' : 'secondary'}
                            onClick={() => handleToggle(p.id)}
                          >
                            {p.isActive ? 'Deactivate' : 'Activate'}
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
        title={editing ? `Edit ${editing.name}` : 'Create Patient'}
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

          {!editing && (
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

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Age
              </label>
              <Input
                type="number"
                min={0}
                max={130}
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Gender
              </label>
              <Select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Blood Group
              </label>
              <Input
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Address
            </label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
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
              {saving ? 'Saving...' : 'Save Patient'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
