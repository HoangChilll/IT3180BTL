import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { ChangePasswordModal } from '@/features/staff/ChangePasswordModal';
import { useRole } from '@/features/staff/RoleContext';
import { ROLE_LABELS } from '@/lib/labels';
import { canOpen, type PagePath } from '@/lib/permissions';

interface NavGroup {
  title?: string;
  items: { label: string; to: PagePath }[];
}

const NAV_GROUPS: NavGroup[] = [
  { items: [{ label: 'Bảng điều khiển', to: '/' }] },
  {
    title: 'Thu tiền',
    items: [
      { label: 'Quầy thu tiền', to: '/collections/counter' },
      { label: 'Phiếu thu', to: '/collections/receipts' },
      { label: 'Báo cáo tài chính', to: '/reports' },
    ],
  },
  {
    title: 'Phí và hóa đơn',
    items: [
      { label: 'Hóa đơn phí', to: '/billing/invoices' },
      { label: 'Hóa đơn thu hộ', to: '/v2/utilities' },
      { label: 'Đơn giá', to: '/billing/fee-rates' },
      { label: 'Đợt đóng góp', to: '/billing/campaigns' },
      { label: 'Xe gửi hầm', to: '/v2/vehicles' },
    ],
  },
  {
    title: 'Căn hộ và cư dân',
    items: [
      { label: 'Căn hộ', to: '/residency/apartments' },
      { label: 'Cư dân', to: '/residency/residents' },
      { label: 'Biến động cư trú', to: '/residency/events' },
      { label: 'Báo cáo nhân khẩu', to: '/residency/roster' },
    ],
  },
  { title: 'Hệ thống', items: [{ label: 'Tài khoản cán bộ', to: '/admin/staff' }] },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const navigate = useNavigate();
  const { role, currentStaffName, logout } = useRole();
  const [passwordOpen, setPasswordOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-brand-900/50 transition-opacity lg:hidden ${
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-ink-200 bg-white transition-[transform,visibility] duration-200 lg:visible lg:translate-x-0 ${
          mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
        aria-label="Menu chính"
      >
        <div className="flex h-14 shrink-0 items-center gap-2.5 px-5">
          <Logo className="h-7 w-7" />
          <span className="text-base font-semibold text-ink-900 [font-stretch:112%]">BlueMoon</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="ml-auto rounded p-1 text-ink-500 hover:bg-ink-100 lg:hidden"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canOpen(role, item.to));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title ?? 'home'}>
                {group.title && <div className="px-2 pb-1 text-[13px] text-ink-500">{group.title}</div>}
                <ul>
                  {visibleItems.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `block rounded px-2 py-1.5 text-sm ${
                            isActive
                              ? 'bg-brand-50 font-semibold text-brand-700'
                              : 'text-ink-700 hover:bg-ink-50 hover:text-ink-900'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-ink-200 px-5 py-3">
          <div className="truncate text-sm font-semibold text-ink-900">{currentStaffName}</div>
          <div className="truncate text-[13px] text-ink-500">{ROLE_LABELS[role].label}</div>
          <div className="mt-2 flex gap-4 text-[13px]">
            <button type="button" onClick={() => setPasswordOpen(true)} className="bm-link">
              Đổi mật khẩu
            </button>
            <button type="button" onClick={handleLogout} className="bm-link">
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </>
  );
};
