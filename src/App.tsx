// src/App.tsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from '@/components/theme-provider';
import RequireAuth from '@/components/requireAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Login from '@/pages/login';
import Dashboard from '@/pages/Dashboard';
import MembersPage from '@/pages/members';
import CongregationsPage from '@/pages/congregation';
import ContributionsPage from '@/pages/contributions';
import PledgesPage from '@/pages/pledges';
import GroupsPage from '@/pages/groups';
import RegionsPage from '@/pages/regions';
import PresbyteriesPage from '@/pages/presbyteries';
import ParishesPage from '@/pages/parishes';
import SystemConfigPage from '@/pages/system-config';
import AttendancePage from '@/pages/attendance';
import AuditLogsPage from '@/pages/audit_logs';
import RolesManagement from './pages/roles-management';
import ManageAccountPage from '@/pages/manage-account';
import AddMemberPage from '@/pages/add_member';




function App() {
  return (
    <ThemeProvider defaultTheme="light">
      <Router future={{ v7_relativeSplatPath: true }}>
        <div className='min-h-screen bg-white dark:bg-gray-900'>
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                fontSize: '1rem',
                padding: '14px 18px'
              }
            }}
          />
          <Routes>

            <Route path="/login" element={<Login />} />

            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="members" element={<MembersPage />} />
              <Route path="congregations" element={<CongregationsPage />} />
              <Route path="contributions" element={<ContributionsPage />} />
              <Route path="pledges" element={<PledgesPage />} />
              <Route path="groups" element={<GroupsPage />} />
              <Route path="regions" element={<RegionsPage />} />
              <Route path="presbyteries" element={<PresbyteriesPage />} />
              <Route path="parishes" element={<ParishesPage />} />
              <Route path="system-config" element={<SystemConfigPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="auditlogs" element={<AuditLogsPage />} />
              <Route path="roles-management" element={<RolesManagement />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
              <Route path="manage-account" element={<ManageAccountPage />} />
              <Route path="newmember" element={<AddMemberPage />} />

            </Route>

            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />

          </Routes>

        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;