import { Navigate, Route, Routes } from 'react-router-dom';
import AuthLayout from '@/layouts/AuthLayout';
import DashboardLayout from '@/layouts/DashboardLayout';
import ProtectedRoute from '@/routes/ProtectedRoute';
import PublicOnlyRoute from '@/routes/PublicOnlyRoute';
import RoleRoute from '@/routes/RoleRoute';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import CompaniesPage from '@/pages/CompaniesPage';
import CompanyDetailsPage from '@/pages/CompanyDetailsPage';
import ContactsPage from '@/pages/ContactsPage';
import LeadsPage from '@/pages/LeadsPage';
import CampaignsPage from '@/pages/CampaignsPage';
import CampaignDetailsPage from '@/pages/CampaignDetailsPage';
import TasksPage from '@/pages/TasksPage';
import NotificationsPage from '@/pages/NotificationsPage';
import UserManagementPage from '@/pages/UserManagementPage';
import ProfilePage from '@/pages/ProfilePage';
import NotFoundPage from '@/pages/NotFoundPage';

export function AppRoutes() {
  return (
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
  );
}

export default AppRoutes;
