import React, { useEffect, useState } from 'react';
import { Pill, Plus, Search } from 'lucide-react';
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
import { Medicine, PaginatedResponse, PaginationMeta } from '../../types';
import { formatDisplayDate, formatINR } from '../../utils/format';

export function PharmacistMedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [expiredOnly, setExpiredOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMedicines = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Medicine>>('/medicines', {
        params: {
          page: targetPage,
          limit: 10,
          includeInactive: 'true',
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(lowStockOnly ? { lowStock: 'true' } : {}),
          ...(expiredOnly ? { expired: 'true' } : {}),
        },
      });
      setMedicines(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load medicines'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, lowStockOnly, expiredOnly]);

  const openAddModal = () => {
    setEditingMed(null);
    setName('');
    setCategory('Analgesic');
    setDescription('');
    setPrice('');
    setStock('50');
    setExpiryDate('2027-12-31');
    setModalOpen(true);
  };

  const openEditModal = (med: Medicine) => {
    setEditingMed(med);
    setName(med.name);
    setCategory(med.category);
    setDescription(med.description);
    setPrice(String(med.price));
    setStock(String(med.stock));
    setExpiryDate(med.expiryDate);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        price: Number(price),
        stock: Number(stock),
        expiryDate,
      };
      if (editingMed) {
        await api.put(`/medicines/${editingMed.id}`, payload);
        toast.success('Medicine updated!');
      } else {
        await api.post('/medicines', payload);
        toast.success('Medicine added to catalog!');
      }
      setModalOpen(false);
      loadMedicines(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save medicine'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      await api.patch(`/medicines/${id}/toggle-active`);
      toast.success('Medicine status updated.');
      loadMedicines(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to toggle active status'));
    }
  };

  return (
    <DashboardLayout
      title="Medicine Inventory"
      subtitle="Add, edit, restock, and manage medicine expiry & active status"
      actions={
        <Button size="sm" onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Medicine
        </Button>
      }
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadMedicines(1);
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine name or category..."
                className="pl-10"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => {
                  setLowStockOnly(e.target.checked);
                  setPage(1);
                }}
              />
              Low Stock (&lt; 10)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={expiredOnly}
                onChange={(e) => {
                  setExpiredOnly(e.target.checked);
                  setPage(1);
                }}
              />
              Expired Only
            </label>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading medicines..." />
        ) : medicines.length === 0 ? (
          <EmptyState
            icon={<Pill className="h-6 w-6" />}
            title="No medicines found"
            description="Adjust filters or add a new medicine."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Medicine</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Stock</th>
                    <th className="px-5 py-3.5">Expiry</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medicines.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{m.name}</p>
                        <p className="max-w-xs truncate text-xs text-slate-500">
                          {m.description}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{m.category}</td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {formatINR(m.price)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold">
                        <span
                          className={
                            m.stock === 0
                              ? 'text-rose-600'
                              : m.stock < 10
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }
                        >
                          {m.stock}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {formatDisplayDate(m.expiryDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {!m.isActive && <StatusBadge status="INACTIVE" />}
                          {m.isExpired && <StatusBadge status="EXPIRED" />}
                          {m.isOutOfStock ? (
                            <StatusBadge status="OUT_OF_STOCK" />
                          ) : m.isLowStock ? (
                            <StatusBadge status="LOW_STOCK" />
                          ) : (
                            <StatusBadge status="IN_STOCK" />
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(m)}
                          >
                            Edit / Stock
                          </Button>
                          <Button
                            size="sm"
                            variant={m.isActive ? 'ghost' : 'secondary'}
                            onClick={() => handleToggleActive(m.id)}
                          >
                            {m.isActive ? 'Deactivate' : 'Activate'}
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
        title={editingMed ? `Edit ${editingMed.name}` : 'Add New Medicine'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Medicine Name *
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Category *
              </label>
              <Input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Description
            </label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Price (₹) *
              </label>
              <Input
                type="number"
                min={0}
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Stock *
              </label>
              <Input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Expiry Date *
              </label>
              <Input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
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
              {saving ? 'Saving...' : 'Save Medicine'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
