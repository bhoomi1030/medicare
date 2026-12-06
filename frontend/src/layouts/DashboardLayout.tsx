import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Calendar,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pill,
  Search,
  Settings,
  ShoppingCart,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Role } from '../types';
import { getInitials } from '../utils/format';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

function getNavItemsForRole(role: Role): NavItem[] {
  switch (role) {
    case 'PATIENT':
      return [
        { label: 'Dashboard', to: '/patient/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'Find Doctors', to: '/patient/doctors', icon: <Search className="h-4 w-4" /> },
        { label: 'My Appointments', to: '/patient/appointments', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Prescriptions', to: '/patient/prescriptions', icon: <FileText className="h-4 w-4" /> },
        { label: 'Pharmacy', to: '/patient/pharmacy', icon: <Pill className="h-4 w-4" /> },
        { label: 'Lab Tests', to: '/patient/lab-tests', icon: <FlaskConical className="h-4 w-4" /> },
        { label: 'Profile & Settings', to: '/profile', icon: <Settings className="h-4 w-4" /> },
      ];
    case 'DOCTOR':
      return [
        { label: 'Dashboard & Queue', to: '/doctor/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'All Appointments', to: '/doctor/appointments', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Prescriptions', to: '/doctor/prescriptions', icon: <FileText className="h-4 w-4" /> },
        { label: 'Lab Orders', to: '/doctor/lab-orders', icon: <FlaskConical className="h-4 w-4" /> },
        { label: 'Profile & Timings', to: '/profile', icon: <Settings className="h-4 w-4" /> },
      ];
    case 'PHARMACIST':
      return [
        { label: 'Dashboard', to: '/pharmacist/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'Medicine Inventory', to: '/pharmacist/medicines', icon: <Pill className="h-4 w-4" /> },
        { label: 'Medicine Orders', to: '/pharmacist/orders', icon: <Package className="h-4 w-4" /> },
        { label: 'Prescriptions', to: '/pharmacist/prescriptions', icon: <FileText className="h-4 w-4" /> },
        { label: 'Profile & Settings', to: '/profile', icon: <Settings className="h-4 w-4" /> },
      ];
    case 'ADMIN':
      return [
        { label: 'Overview', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'Doctors', to: '/admin/doctors', icon: <Stethoscope className="h-4 w-4" /> },
        { label: 'Patients', to: '/admin/patients', icon: <Users className="h-4 w-4" /> },
        { label: 'Appointments', to: '/admin/appointments', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Prescriptions', to: '/admin/prescriptions', icon: <ClipboardList className="h-4 w-4" /> },
        { label: 'Pharmacy & Orders', to: '/admin/pharmacy', icon: <Pill className="h-4 w-4" /> },
        { label: 'Lab Tests', to: '/admin/lab-tests', icon: <FlaskConical className="h-4 w-4" /> },
        { label: 'Profile & Settings', to: '/profile', icon: <Settings className="h-4 w-4" /> },
      ];
  }
}

export function DashboardLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const navItems = getNavItemsForRole(user.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-teal-950 text-white">
      <div className="flex items-center justify-between border-b border-teal-900/80 px-5 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-teal-950 font-bold">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">MediCare</p>
            <p className="text-[11px] text-teal-300">{user.role} PORTAL</p>
          </div>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1 text-teal-200 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-teal-100/80 hover:bg-teal-900/70 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-teal-900/80 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-300">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-teal-300">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-teal-800 bg-teal-900/60 px-3 py-2 text-xs font-medium text-teal-100 hover:bg-teal-900"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {user.role === 'PATIENT' && (
                <Link
                  to="/patient/pharmacy"
                  className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>Cart ({totalItems})</span>
                </Link>
              )}
              {actions}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
