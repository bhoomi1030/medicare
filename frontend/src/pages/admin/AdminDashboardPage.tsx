import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Download,
  IndianRupee,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
import { Appointment, Medicine } from '../../types';
import { formatDisplayDate, formatINR, formatSlotTime } from '../../utils/format';

interface AdminDashboardData {
  kpis: {
    totalPatients: number;
    totalDoctors: number;
    todayAppointments: number;
    totalRevenue: number;
    consultationRevenue: number;
    pharmacyRevenue: number;
  };
  appointmentsLast7Days: Array<{
    date: string;
    day: string;
    appointments: number;
    completed: number;
  }>;
  revenueTrend: Array<{
    date: string;
    day: string;
    revenue: number;
  }>;
  patientsByDepartment: Array<{
    department: string;
    count: number;
  }>;
  latestAppointments: Appointment[];
  lowStockMedicines: Medicine[];
  recentRegistrations: Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  }>;
}

const CHART_COLORS = ['#0f766e', '#10b981', '#0ea5e9', '#f59e0b', '#6366f1', '#ec4899'];

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportType, setExportType] = useState('appointments');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await api.get<AdminDashboardData>('/dashboard/admin');
        setData(res.data);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load admin analytics'));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/reports/export', {
        params: { type: exportType },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `medicare_${exportType}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${exportType} CSV report`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'CSV export failed'));
    }
  };

  return (
    <DashboardLayout
      title="Admin Overview"
      subtitle="Hospital performance, revenue analytics, and clinical metrics"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={exportType}
            onChange={(e) => setExportType(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="appointments">Appointments CSV</option>
            <option value="patients">Patients CSV</option>
            <option value="medicines">Medicines CSV</option>
            <option value="orders">Orders CSV</option>
          </select>
          <Button size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export Report
          </Button>
        </div>
      }
    >
      {loading || !data ? (
        <LoadingSpinner label="Loading live hospital analytics..." />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total Patients"
              value={data.kpis.totalPatients}
              sublabel="Registered patient profiles"
              icon={<Users className="h-5 w-5" />}
            />
            <KpiCard
              label="Active Doctors"
              value={data.kpis.totalDoctors}
              sublabel="Available specialists"
              icon={<Stethoscope className="h-5 w-5" />}
              accentClass="bg-emerald-50 text-emerald-700"
            />
            <KpiCard
              label="Today's Appointments"
              value={data.kpis.todayAppointments}
              sublabel="Active bookings today"
              icon={<Calendar className="h-5 w-5" />}
              accentClass="bg-sky-50 text-sky-700"
            />
            <KpiCard
              label="Total Revenue"
              value={formatINR(data.kpis.totalRevenue)}
              sublabel={`Consult: ${formatINR(data.kpis.consultationRevenue)} • Rx: ${formatINR(data.kpis.pharmacyRevenue)}`}
              icon={<IndianRupee className="h-5 w-5" />}
              accentClass="bg-amber-50 text-amber-700"
            />
          </div>

          {/* Charts Row 1 */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-7">
              <h2 className="text-sm font-bold text-slate-900">
                Appointments — Last 7 Days
              </h2>
              <p className="text-xs text-slate-500">
                Live booking volume from PostgreSQL
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.appointmentsLast7Days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar
                      dataKey="appointments"
                      name="Total Appointments"
                      fill="#0f766e"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 lg:col-span-5">
              <h2 className="text-sm font-bold text-slate-900">
                Patients by Department
              </h2>
              <p className="text-xs text-slate-500">
                Unique patients per medical specialty
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.patientsByDepartment}
                      dataKey="count"
                      nameKey="department"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {data.patientsByDepartment.map((entry, idx) => (
                        <Cell
                          key={entry.department}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                {data.patientsByDepartment.map((d, idx) => (
                  <span key={d.department} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                      }}
                    />
                    {d.department} ({d.count})
                  </span>
                ))}
              </div>
            </Card>
          </div>

          {/* Revenue Trend Chart */}
          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Revenue Trend — Last 7 Days (₹)
            </h2>
            <p className="text-xs text-slate-500">
              Completed consultations + pharmacy orders
            </p>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => formatINR(v)} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#0f766e' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Tables: Latest Appointments, Low Stock, Recent Registrations */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="overflow-hidden lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">
                  Latest Appointments
                </h2>
                <Link
                  to="/admin/appointments"
                  className="text-xs font-semibold text-teal-800 hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Patient</th>
                      <th className="px-4 py-2.5">Doctor</th>
                      <th className="px-4 py-2.5">Date & Slot</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.latestAppointments.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {a.patient.name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {a.doctor.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                          {formatDisplayDate(a.appointmentDate)} •{' '}
                          {formatSlotTime(a.slotTime)}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={a.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="space-y-6 lg:col-span-5">
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    Low-Stock Medicines
                  </h2>
                  <Link
                    to="/admin/pharmacy"
                    className="text-xs font-semibold text-teal-800 hover:underline"
                  >
                    Manage
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {data.lowStockMedicines.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between px-5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-slate-800">{m.name}</span>
                      <span
                        className={`font-bold ${
                          m.stock === 0 ? 'text-rose-600' : 'text-amber-700'
                        }`}
                      >
                        {m.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    Recent Registrations
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {data.recentRegistrations.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between px-5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-slate-500">{u.email}</p>
                      </div>
                      <StatusBadge status={u.role} />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
