import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AuthLayout from '@/layouts/AuthLayout';
import DashboardLayout from '@/layouts/DashboardLayout';
import ProtectedRoute from '@/routes/ProtectedRoute';
import PublicOnlyRoute from '@/routes/PublicOnlyRoute';
import RoleRoute from '@/routes/RoleRoute';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const CompaniesPage = lazy(() => import('@/pages/CompaniesPage'));
const CompanyDetailsPage = lazy(() => import('@/pages/CompanyDetailsPage'));
const ContactsPage = lazy(() => import('@/pages/ContactsPage'));
const LeadsPage = lazy(() => import('@/pages/LeadsPage'));
const CampaignsPage = lazy(() => import('@/pages/CampaignsPage'));
const CampaignDetailsPage = lazy(() => import('@/pages/CampaignDetailsPage'));
const TasksPage = lazy(() => import('@/pages/TasksPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const UserManagementPage = lazy(() => import('@/pages/UserManagementPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function RouteLoadingFallback() {
  return (
    <div
      className="flex min-h-[240px] items-center justify-center p-6 text-sm text-[var(--mp-text-secondary)]"
      role="status"
      aria-live="polite"
    >
      Loading view...
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public Auth Layout Routes (redirect authenticated staff to /dashboard) */}
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Protected Application Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />

          {/* Sales + Admin CRM Detail & Pipeline Routes */}
          <Route element={<RoleRoute allowedRoles={['Admin', 'Sales Manager', 'Sales Representative']} />}>
            <Route path="/companies/:id" element={<CompanyDetailsPage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
          </Route>

          {/* Marketing + Admin Campaign Routes */}
          <Route element={<RoleRoute allowedRoles={['Admin', 'Marketing Manager']} />}>
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/campaigns/:id" element={<CampaignDetailsPage />} />
          </Route>

          {/* Admin-Only User Management & Settings */}
          <Route element={<RoleRoute allowedRoles={['Admin']} />}>
            <Route path="/user-management" element={<UserManagementPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}

export default AppRoutes;
