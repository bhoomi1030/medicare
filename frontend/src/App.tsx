import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import {
  AuthProvider,
  getDashboardPathForRole,
  useAuth,
} from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

import { PatientDashboardPage } from './pages/patient/PatientDashboardPage';
import { FindDoctorsPage } from './pages/patient/FindDoctorsPage';
import { DoctorProfilePage } from './pages/patient/DoctorProfilePage';
import { BookAppointmentPage } from './pages/patient/BookAppointmentPage';
import { PatientAppointmentsPage } from './pages/patient/PatientAppointmentsPage';
import { PatientPrescriptionsPage } from './pages/patient/PatientPrescriptionsPage';
import { PatientPharmacyPage } from './pages/patient/PatientPharmacyPage';
import { PatientLabTestsPage } from './pages/patient/PatientLabTestsPage';

import { DoctorDashboardPage } from './pages/doctor/DoctorDashboardPage';
import { DoctorAppointmentsPage } from './pages/doctor/DoctorAppointmentsPage';
import { DoctorPrescriptionsPage } from './pages/doctor/DoctorPrescriptionsPage';
import { DoctorLabOrdersPage } from './pages/doctor/DoctorLabOrdersPage';

import { PharmacistDashboardPage } from './pages/pharmacist/PharmacistDashboardPage';
import { PharmacistMedicinesPage } from './pages/pharmacist/PharmacistMedicinesPage';
import { PharmacistOrdersPage } from './pages/pharmacist/PharmacistOrdersPage';
import { PharmacistPrescriptionsPage } from './pages/pharmacist/PharmacistPrescriptionsPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDoctorsPage } from './pages/admin/AdminDoctorsPage';
import { AdminPatientsPage } from './pages/admin/AdminPatientsPage';
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage';
import { AdminLabTestsPage } from './pages/admin/AdminLabTestsPage';

import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';
import { NotFoundPage } from './pages/shared/NotFoundPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster position="top-right" richColors closeButton />
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Patient Routes */}
            <Route
              path="/patient/dashboard"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <PatientDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/doctors"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <FindDoctorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/doctors/:id"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <DoctorProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/book/:doctorId"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/appointments"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <PatientAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/prescriptions"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <PatientPrescriptionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/pharmacy"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <PatientPharmacyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/lab-tests"
              element={
                <ProtectedRoute allowedRoles={['PATIENT']}>
                  <PatientLabTestsPage />
                </ProtectedRoute>
              }
            />

            {/* Doctor Routes */}
            <Route
              path="/doctor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['DOCTOR']}>
                  <DoctorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/appointments"
              element={
                <ProtectedRoute allowedRoles={['DOCTOR']}>
                  <DoctorAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/prescriptions"
              element={
                <ProtectedRoute allowedRoles={['DOCTOR']}>
                  <DoctorPrescriptionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/lab-orders"
              element={
                <ProtectedRoute allowedRoles={['DOCTOR']}>
                  <DoctorLabOrdersPage />
                </ProtectedRoute>
              }
            />

            {/* Pharmacist Routes */}
            <Route
              path="/pharmacist/dashboard"
              element={
                <ProtectedRoute allowedRoles={['PHARMACIST']}>
                  <PharmacistDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pharmacist/medicines"
              element={
                <ProtectedRoute allowedRoles={['PHARMACIST']}>
                  <PharmacistMedicinesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pharmacist/orders"
              element={
                <ProtectedRoute allowedRoles={['PHARMACIST']}>
                  <PharmacistOrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pharmacist/prescriptions"
              element={
                <ProtectedRoute allowedRoles={['PHARMACIST']}>
                  <PharmacistPrescriptionsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/doctors"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDoctorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/patients"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminPatientsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/appointments"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/prescriptions"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <PharmacistPrescriptionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/pharmacy"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <PharmacistMedicinesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/lab-tests"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminLabTestsPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Profile & Settings */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfileSettingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
