import React, { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';

const PageFallback: React.FC = () => (
  <div className="animate-pulse space-y-4" role="status" aria-label="Đang tải trang">
    <div className="h-7 w-64 rounded bg-ink-200" />
    <div className="h-4 w-96 max-w-full rounded bg-ink-100" />
    <div className="h-64 rounded-lg bg-ink-100" />
  </div>
);

export const AppLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Đóng menu trên điện thoại sau khi chuyển trang
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-60">
        <Topbar onOpenMenu={() => setMobileOpen(true)} />
        <main className="w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
