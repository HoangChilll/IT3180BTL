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
  Zap,
} from 'lucide-react';
import type { RoleCode } from '@/types/api';
import { useRole } from '@/context/RoleContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: RoleCode[];
  badge?: string;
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
        roles: ['ADMIN', 'ACCOUNTANT', 'CASHIER', 'RESIDENCY_OFFICER'],
      },
    ],
  },
  {
    title: 'Phân hệ 1 · Quản trị & Dân cư',
    items: [
      {
        label: 'Tài khoản cán bộ',
        to: '/admin/staff',
        icon: ShieldCheck,
        roles: ['ADMIN'],
      },
      {
        label: 'Quản lý Căn hộ',
        to: '/residency/apartments',
        icon: Building2,
        roles: ['ADMIN', 'RESIDENCY_OFFICER', 'ACCOUNTANT', 'CASHIER'],
      },
      {
        label: 'Hồ sơ Cư dân',
        to: '/residency/residents',
        icon: Users,
        roles: ['ADMIN', 'RESIDENCY_OFFICER'],
      },
      {
        label: 'Biến động cư trú',
        to: '/residency/events',
        icon: Repeat,
        roles: ['ADMIN', 'RESIDENCY_OFFICER'],
      },
      {
        label: 'Báo cáo nhân khẩu',
        to: '/residency/roster',
        icon: ClipboardList,
        roles: ['ADMIN', 'RESIDENCY_OFFICER'],
      },
    ],
  },
  {
    title: 'Phân hệ 2 · Phí, Xe & Thu hộ',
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
        label: 'Hóa đơn & Bảng kê',
        to: '/billing/invoices',
        icon: FileSpreadsheet,
        roles: ['ADMIN', 'ACCOUNTANT'],
      },
      {
        label: 'Quản lý Xe',
        to: '/v2/vehicles',
        icon: Car,
        roles: ['ADMIN', 'ACCOUNTANT', 'RESIDENCY_OFFICER'],
        badge: 'V2',
      },
      {
        label: 'Hóa đơn thu hộ',
        to: '/v2/utilities',
        icon: Zap,
        roles: ['ADMIN', 'ACCOUNTANT'],
        badge: 'V2',
      },
    ],
  },
  {
    title: 'Phân hệ 3 · Thu tiền & Báo cáo',
    items: [
      {
        label: 'Quầy thu tiền',
        to: '/collections/counter',
        icon: CreditCard,
        roles: ['ADMIN', 'ACCOUNTANT', 'CASHIER'],
      },
      {
        label: 'Tra cứu Phiếu thu',
        to: '/collections/receipts',
        icon: Receipt,
        roles: ['ADMIN', 'ACCOUNTANT', 'CASHIER'],
      },
      {
        label: 'Trung tâm Báo cáo',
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
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { role } = useRole();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-bluemoon-900 text-slate-200 border-r border-slate-800 transition-all duration-200 ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      {/* Brand header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-950/40">
            <Moon className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-white truncate">BlueMoon</div>
              <div className="text-[11px] text-indigo-300/80 truncate">Quản trị Chung cư</div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(role));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && (
                          <span className="flex-1 truncate flex items-center justify-between gap-2">
                            <span className="truncate">{item.label}</span>
                            {item.badge && (
                              <span className="rounded bg-indigo-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                                {item.badge}
                              </span>
                            )}
                          </span>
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

      {/* Footer version */}
      {!collapsed && (
        <div className="px-4 py-3 border-t border-slate-800/80 text-[11px] text-slate-400">
          API v1 · 52 endpoints
        </div>
      )}
    </aside>
  );
};
