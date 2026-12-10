import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RoleProvider } from '@/context/RoleContext';
import { ToastContainer } from '@/lib/toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { useRole } from '@/context/RoleContext';

// Dashboard
import { DashboardPage } from '@/features/dashboard/DashboardPage';

// Phân hệ 1 · Quản trị & Dân cư (A01–A26)
import { StaffUsersPage } from '@/features/admin/StaffUsersPage';
import { ApartmentsPage } from '@/features/residency/ApartmentsPage';
import { ApartmentDetailPage } from '@/features/residency/ApartmentDetailPage';
import { ResidentsPage } from '@/features/residency/ResidentsPage';
import { ResidencyEventsPage } from '@/features/residency/ResidencyEventsPage';
import { ResidencyRosterPage } from '@/features/residency/ResidencyRosterPage';

// Phân hệ 2 · Phí, Đóng góp & Giai đoạn 2 (B01–B10, V2-B01–V2-B08)
import { FeeRatesPage } from '@/features/billing/FeeRatesPage';
import { DonationCampaignsPage } from '@/features/billing/DonationCampaignsPage';
import { FeeInvoicesPage } from '@/features/billing/FeeInvoicesPage';
import { VehiclesPage } from '@/features/vehicles-utilities/VehiclesPage';
import { UtilityBillsPage } from '@/features/vehicles-utilities/UtilityBillsPage';

// Phân hệ 3 · Thu tiền & Báo cáo (C01–C08)
import { CollectionCounterPage } from '@/features/collections/CollectionCounterPage';
import { ReceiptsPage } from '@/features/collections/ReceiptsPage';
import { ReportsCenterPage } from '@/features/reports/ReportsCenterPage';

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
