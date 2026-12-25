import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';
import { ScrollToTop } from './components/ScrollToTop';
import { AdminAuthProvider } from './hooks/useAdminAuth';
import { PublicConfigProvider } from './hooks/usePublicConfig';
import { AdminLayout } from './layouts/AdminLayout';
import { CustomerLayout } from './layouts/CustomerLayout';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { MyCardPage } from './pages/MyCardPage';
import { OffersPage } from './pages/OffersPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminMembersPage } from './pages/admin/AdminMembersPage';
import { AdminOffersPage } from './pages/admin/AdminOffersPage';
import { AdminPointsPage } from './pages/admin/AdminPointsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminTransactionsPage } from './pages/admin/AdminTransactionsPage';

export function App() {
  return (
    <PublicConfigProvider>
      <AdminAuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Customer Public Website */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/my-card" element={<MyCardPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Route>

            {/* Admin Auth */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="points" element={<AdminPointsPage />} />
              <Route path="members" element={<AdminMembersPage />} />
              <Route path="transactions" element={<AdminTransactionsPage />} />
              <Route path="offers" element={<AdminOffersPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AdminAuthProvider>
    </PublicConfigProvider>
  );
}

export default App;
