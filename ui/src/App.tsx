import React, { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RoleProvider } from '@/context/RoleContext';
import { ToastContainer } from '@/lib/toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { useRole } from '@/context/RoleContext';

// Dashboard
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));

// Phân hệ 1 · Quản trị & Dân cư (A01–A26)
const StaffUsersPage = lazy(() => import('@/features/admin/StaffUsersPage').then((m) => ({ default: m.StaffUsersPage })));
const ApartmentsPage = lazy(() => import('@/features/residency/ApartmentsPage').then((m) => ({ default: m.ApartmentsPage })));
const ApartmentDetailPage = lazy(() => import('@/features/residency/ApartmentDetailPage').then((m) => ({ default: m.ApartmentDetailPage })));
const ResidentsPage = lazy(() => import('@/features/residency/ResidentsPage').then((m) => ({ default: m.ResidentsPage })));
const ResidencyEventsPage = lazy(() => import('@/features/residency/ResidencyEventsPage').then((m) => ({ default: m.ResidencyEventsPage })));
const ResidencyRosterPage = lazy(() => import('@/features/residency/ResidencyRosterPage').then((m) => ({ default: m.ResidencyRosterPage })));

// Phân hệ 2 · Phí, Đóng góp & Giai đoạn 2 (B01–B10, V2-B01–V2-B08)
const FeeRatesPage = lazy(() => import('@/features/billing/FeeRatesPage').then((m) => ({ default: m.FeeRatesPage })));
const DonationCampaignsPage = lazy(() => import('@/features/billing/DonationCampaignsPage').then((m) => ({ default: m.DonationCampaignsPage })));
const FeeInvoicesPage = lazy(() => import('@/features/billing/FeeInvoicesPage').then((m) => ({ default: m.FeeInvoicesPage })));
const VehiclesPage = lazy(() => import('@/features/vehicles-utilities/VehiclesPage').then((m) => ({ default: m.VehiclesPage })));
const UtilityBillsPage = lazy(() => import('@/features/vehicles-utilities/UtilityBillsPage').then((m) => ({ default: m.UtilityBillsPage })));

// Phân hệ 3 · Thu tiền & Báo cáo (C01–C08)
const CollectionCounterPage = lazy(() => import('@/features/collections/CollectionCounterPage').then((m) => ({ default: m.CollectionCounterPage })));
const ReceiptsPage = lazy(() => import('@/features/collections/ReceiptsPage').then((m) => ({ default: m.ReceiptsPage })));
const ReportsCenterPage = lazy(() => import('@/features/reports/ReportsCenterPage').then((m) => ({ default: m.ReportsCenterPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const ProtectedLayout: React.FC = () => {
  const { session } = useRole();
  if (!session) return <Navigate to="/login" replace />;
  return <AppLayout />;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <RoleProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<ProtectedLayout />}>
              <Route index element={<DashboardPage />} />

              {/* Phân hệ 1 */}
              <Route path="admin/staff" element={<StaffUsersPage />} />
              <Route path="residency/apartments" element={<ApartmentsPage />} />
              <Route path="residency/apartments/:id" element={<ApartmentDetailPage />} />
              <Route path="residency/residents" element={<ResidentsPage />} />
              <Route path="residency/events" element={<ResidencyEventsPage />} />
              <Route path="residency/roster" element={<ResidencyRosterPage />} />

              {/* Phân hệ 2 */}
              <Route path="billing/fee-rates" element={<FeeRatesPage />} />
              <Route path="billing/campaigns" element={<DonationCampaignsPage />} />
              <Route path="billing/invoices" element={<FeeInvoicesPage />} />
              <Route path="v2/vehicles" element={<VehiclesPage />} />
              <Route path="v2/utilities" element={<UtilityBillsPage />} />

              {/* Phân hệ 3 */}
              <Route path="collections/counter" element={<CollectionCounterPage />} />
              <Route path="collections/receipts" element={<ReceiptsPage />} />
              <Route path="reports" element={<ReportsCenterPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <ToastContainer />
      </RoleProvider>
    </QueryClientProvider>
  );
};

export default App;
