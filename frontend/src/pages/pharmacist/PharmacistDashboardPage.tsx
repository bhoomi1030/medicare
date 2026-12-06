import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Package,
  Pill,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  KpiCard,
  LoadingSpinner,
  StatusBadge,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { Medicine, Order } from '../../types';
import { formatDisplayDate, formatINR } from '../../utils/format';

interface PharmacistDashboardData {
  kpis: {
    totalActiveMedicines: number;
    lowStockCount: number;
    outOfStockCount: number;
    expiredCount: number;
    pendingOrders: number;
    deliveredOrders: number;
  };
  lowStockMedicines: Medicine[];
  recentOrders: Order[];
}

export function PharmacistDashboardPage() {
  const [data, setData] = useState<PharmacistDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get<PharmacistDashboardData>('/dashboard/pharmacist');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load pharmacy dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleFulfilOrder = async (orderId: number) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: 'DELIVERED' });
      toast.success(`Order #ORD-${orderId} marked DELIVERED`);
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fulfil order'));
    }
  };

  return (
    <DashboardLayout
      title="Pharmacy Dashboard"
      subtitle="Monitor medicine stock alerts, expiry warnings, and patient orders"
      actions={
        <Link to="/pharmacist/medicines">
          <Button size="sm">Manage Inventory</Button>
        </Link>
      }
    >
      {loading || !data ? (
        <LoadingSpinner label="Loading pharmacy overview..." />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Active Medicines"
              value={data.kpis.totalActiveMedicines}
              sublabel="In master catalog"
              icon={<Pill className="h-5 w-5" />}
            />
            <KpiCard
              label="Low / Out of Stock"
              value={data.kpis.lowStockCount}
              sublabel={`${data.kpis.outOfStockCount} out of stock • ${data.kpis.expiredCount} expired`}
              icon={<AlertTriangle className="h-5 w-5" />}
              accentClass="bg-amber-50 text-amber-700"
            />
            <KpiCard
              label="Pending Orders"
              value={data.kpis.pendingOrders}
              sublabel="Awaiting fulfilment"
              icon={<Clock className="h-5 w-5" />}
              accentClass="bg-sky-50 text-sky-700"
            />
            <KpiCard
              label="Delivered Orders"
              value={data.kpis.deliveredOrders}
              sublabel="Fulfilled orders"
              icon={<CheckCircle2 className="h-5 w-5" />}
              accentClass="bg-emerald-50 text-emerald-700"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Low Stock Alert List */}
            <Card className="overflow-hidden lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">
                  Low-Stock Alerts (Stock &lt; 10)
                </h2>
                <Link
                  to="/pharmacist/medicines"
                  className="text-xs font-semibold text-teal-800 hover:underline"
                >
                  Restock
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.lowStockMedicines.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">
                    All medicines are well stocked.
                  </p>
                ) : (
                  data.lowStockMedicines.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between px-5 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{m.name}</p>
                        <p className="text-xs text-slate-500">
                          {m.category} • Exp: {formatDisplayDate(m.expiryDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`text-xs font-bold ${
                            m.stock === 0 ? 'text-rose-600' : 'text-amber-700'
                          }`}
                        >
                          {m.stock} left
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Recent Orders */}
            <Card className="overflow-hidden lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">
                  Recent Medicine Orders
                </h2>
                <Link
                  to="/pharmacist/orders"
                  className="text-xs font-semibold text-teal-800 hover:underline"
                >
                  View all orders
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentOrders.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">No orders yet.</p>
                ) : (
                  data.recentOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          #ORD-{o.id} • {o.patient.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {o.items.map((i) => `${i.medicineName} ×${i.quantity}`).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-900">
                          {formatINR(o.totalAmount)}
                        </span>
                        <StatusBadge status={o.status} />
                        {o.status === 'PENDING' && (
                          <Button
                            size="sm"
                            onClick={() => handleFulfilOrder(o.id)}
                          >
                            <Package className="h-3.5 w-3.5" />
                            Fulfil
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
