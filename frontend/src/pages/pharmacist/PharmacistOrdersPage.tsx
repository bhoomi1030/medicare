import { useEffect, useState } from 'react';
import { Package, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { Order, PaginatedResponse, PaginationMeta } from '../../types';
import { formatDisplayDate, formatINR } from '../../utils/format';

export function PharmacistOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadOrders = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<Order>>('/orders', {
        params: {
          page: targetPage,
          limit: 10,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setOrders(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch orders'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  const handleStatusChange = async (
    orderId: number,
    status: 'DELIVERED' | 'CANCELLED'
  ) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      toast.success(
        status === 'DELIVERED'
          ? `Order #ORD-${orderId} fulfilled!`
          : `Order #ORD-${orderId} cancelled & stock restored.`
      );
      loadOrders(page);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update order status'));
    }
  };

  return (
    <DashboardLayout
      title="Medicine Orders"
      subtitle="Fulfil pending patient orders or cancel to restore stock"
    >
      <div className="space-y-5">
        <Card className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadOrders(1);
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, patient, or medicine..."
                className="pl-10"
              />
            </div>
            <Select
              className="w-44"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading pharmacy orders..." />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="No medicine orders found"
            description="Orders placed by patients will appear here."
          />
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <Card key={o.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      #ORD-{o.id} — {o.patient.name} ({o.patient.phone})
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDisplayDate(o.createdAt)}
                      {o.shippingAddress ? ` • ${o.shippingAddress}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-bold text-slate-900">
                      {formatINR(o.totalAmount)}
                    </span>
                    <StatusBadge status={o.status} />
                    {o.status === 'PENDING' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleStatusChange(o.id, 'DELIVERED')}
                        >
                          Mark Delivered
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleStatusChange(o.id, 'CANCELLED')}
                        >
                          Cancel Order
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {o.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-medium text-slate-800">
                        {item.medicineName} × {item.quantity}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatINR(item.lineTotal)}
                      </span>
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
