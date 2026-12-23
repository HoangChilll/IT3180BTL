import React, { lazy } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RoleProvider } from '@/features/staff/RoleContext';
import { ROLE_LABELS } from '@/lib/labels';
import { canOpen, type PagePath } from '@/lib/permissions';
import { ToastContainer } from '@/lib/toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/staff/LoginPage';
import { useRole } from '@/features/staff/RoleContext';

// Dashboard
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));

// Phân hệ 1 · Quản trị & Dân cư (A01–A26)
const StaffUsersPage = lazy(() => import('@/features/staff/StaffUsersPage').then((m) => ({ default: m.StaffUsersPage })));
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
  const { session, checkingSession } = useRole();
  if (!session) return <Navigate to="/login" replace />;
  if (checkingSession) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">Đang kiểm tra phiên làm việc...</div>;
  }
  return <AppLayout />;
};

/** Mở thẳng địa chỉ trang không thuộc vai trò của mình thì báo rõ, không gọi API để nhận lỗi 403. */
const Guard: React.FC<{ page: PagePath; children: React.ReactNode }> = ({ page, children }) => {
  const { role } = useRole();
  if (canOpen(role, page)) return <>{children}</>;
  return (
    <div className="bm-card mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="text-base font-semibold text-slate-900">Bạn không có quyền xem trang này</h1>
      <p className="mt-2 text-sm text-slate-500">
        Vai trò {ROLE_LABELS[role].label} không được cấp chức năng này. Liên hệ Trưởng Ban quản trị nếu bạn cần sử dụng.
      </p>
      <Link to="/" className="bm-btn-primary mt-5 inline-flex">
        Về bảng điều khiển
      </Link>
    </div>
  );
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
              <Route path="admin/staff" element={<Guard page="/admin/staff"><StaffUsersPage /></Guard>} />
              <Route path="residency/apartments" element={<Guard page="/residency/apartments"><ApartmentsPage /></Guard>} />
              <Route path="residency/apartments/:id" element={<Guard page="/residency/apartments"><ApartmentDetailPage /></Guard>} />
              <Route path="residency/residents" element={<Guard page="/residency/residents"><ResidentsPage /></Guard>} />
              <Route path="residency/events" element={<Guard page="/residency/events"><ResidencyEventsPage /></Guard>} />
              <Route path="residency/roster" element={<Guard page="/residency/roster"><ResidencyRosterPage /></Guard>} />

              {/* Phân hệ 2 */}
              <Route path="billing/fee-rates" element={<Guard page="/billing/fee-rates"><FeeRatesPage /></Guard>} />
              <Route path="billing/campaigns" element={<Guard page="/billing/campaigns"><DonationCampaignsPage /></Guard>} />
              <Route path="billing/invoices" element={<Guard page="/billing/invoices"><FeeInvoicesPage /></Guard>} />
              <Route path="v2/vehicles" element={<Guard page="/v2/vehicles"><VehiclesPage /></Guard>} />
              <Route path="v2/utilities" element={<Guard page="/v2/utilities"><UtilityBillsPage /></Guard>} />

              {/* Phân hệ 3 */}
              <Route path="collections/counter" element={<Guard page="/collections/counter"><CollectionCounterPage /></Guard>} />
              <Route path="collections/receipts" element={<Guard page="/collections/receipts"><ReceiptsPage /></Guard>} />
              <Route path="reports" element={<Guard page="/reports"><ReportsCenterPage /></Guard>} />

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
