import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  FileSpreadsheet,
  HeartHandshake,
  LayoutDashboard,
  Moon,
  Receipt,
  Repeat,
  ShieldCheck,
  Tag,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { RoleCode } from '@/types/api';
import { useRole } from '@/context/RoleContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: RoleCode[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Tổng quan',
    items: [
      {
        label: 'Bảng điều khiển',
        to: '/',
        icon: LayoutDashboard,
        roles: ['ADMIN', 'ACCOUNTANT', 'CASHIER', 'RESIDENT_OFFICER'],
      },
    ],
  },
  {
    title: 'Quản trị & dân cư',
    items: [
      {
        label: 'Tài khoản cán bộ',
        to: '/admin/staff',
        icon: ShieldCheck,
        roles: ['ADMIN'],
      },
      {
        label: 'Căn hộ',
        to: '/residency/apartments',
        icon: Building2,
        roles: ['ADMIN', 'RESIDENT_OFFICER', 'ACCOUNTANT', 'CASHIER'],
      },
      {
        label: 'Cư dân',
        to: '/residency/residents',
        icon: Users,
        roles: ['ADMIN', 'RESIDENT_OFFICER'],
      },
      {
        label: 'Biến động cư trú',
        to: '/residency/events',
        icon: Repeat,
        roles: ['ADMIN', 'RESIDENT_OFFICER'],
      },
      {
        label: 'Báo cáo nhân khẩu',
        to: '/residency/roster',
        icon: ClipboardList,
        roles: ['ADMIN', 'RESIDENT_OFFICER'],
      },
    ],
  },
  {
    title: 'Phí, xe & thu hộ',
    items: [
      {
        label: 'Đơn giá dịch vụ',
        to: '/billing/fee-rates',
        icon: Tag,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
      {
        label: 'Đợt đóng góp',
        to: '/billing/campaigns',
        icon: HeartHandshake,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
      {
        label: 'Hóa đơn & bảng kê',
        to: '/billing/invoices',
        icon: FileSpreadsheet,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
      {
        label: 'Xe gửi hầm',
        to: '/v2/vehicles',
        icon: Car,
        roles: ['ADMIN', 'ACCOUNTANT', 'RESIDENT_OFFICER'],
      },
      {
        label: 'Hóa đơn thu hộ',
        to: '/v2/utilities',
        icon: Zap,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
    ],
  },
  {
    title: 'Thu tiền & báo cáo',
    items: [
      {
        label: 'Quầy thu tiền',
        to: '/collections/counter',
        icon: CreditCard,
        roles: ['ADMIN', 'ACCOUNTANT', 'CASHIER'],
      },
      {
        label: 'Phiếu thu',
        to: '/collections/receipts',
        icon: Receipt,
        roles: ['ADMIN', 'ACCOUNTANT', 'CASHIER'],
      },
      {
        label: 'Báo cáo tài chính',
        to: '/reports',
        icon: FileBarChart2,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle, mobileOpen, onCloseMobile }) => {
  const { role, mockMode } = useRole();
  // Trên điện thoại menu luôn hiện đầy đủ chữ; chỉ thu gọn trên màn hình lớn
  const compact = collapsed && !mobileOpen;

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm transition-opacity lg:hidden ${
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bm-sidebar text-slate-300 transition-[transform,width] duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 ${compact ? 'lg:w-[76px]' : 'lg:w-64'}`}
        aria-label="Menu chính"
      >
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-600 text-white shadow-lg shadow-indigo-950/50 ring-1 ring-white/20">
              <Moon className="h-5 w-5" />
            </div>
            {!compact && (
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[15px] font-semibold tracking-tight text-white">BlueMoon</div>
                <div className="truncate text-[11px] text-slate-400">Quản trị chung cư</div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={mobileOpen ? onCloseMobile : onToggle}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-white"
            title={mobileOpen ? 'Đóng menu' : compact ? 'Mở rộng menu' : 'Thu gọn menu'}
            aria-label={mobileOpen ? 'Đóng menu' : compact ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : compact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => item.roles.includes(role));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                {compact ? (
                  <div className="mx-3 mb-2 h-px bg-white/5" />
                ) : (
                  <div className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">
                    {group.title}
                  </div>
                )}
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.to === '/'}
                          title={compact ? item.label : undefined}
                          className={({ isActive }) =>
                            `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition ${
                              compact ? 'justify-center' : ''
                            } ${
                              isActive
                                ? 'bg-white/[0.08] text-white'
                                : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && (
                                <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-indigo-400" aria-hidden="true" />
                              )}
                              <Icon
                                className={`h-[18px] w-[18px] shrink-0 ${
                                  isActive ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300'
                                }`}
                              />
                              {!compact && <span className="truncate">{item.label}</span>}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {!compact && (
          <div className="m-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5 text-[11px] leading-relaxed text-slate-400">
            <div className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${mockMode ? 'bg-amber-400' : 'bg-emerald-400'}`} />
              <span className="font-medium text-slate-300">{mockMode ? 'Dữ liệu mẫu' : 'Đang kết nối máy chủ'}</span>
            </div>
            <div className="mt-0.5 pl-3.5">Ban Quản trị chung cư BlueMoon</div>
          </div>
        )}
      </aside>
    </>
  );
};
