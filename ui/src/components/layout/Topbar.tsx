import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, KeyRound, LogOut, Menu, Search, UserCog, Wifi } from 'lucide-react';
import { ROLE_LABELS } from '@/lib/labels';
import { useRole } from '@/features/staff/RoleContext';
import type { RoleCode } from '@/features/staff/types';
import { residencyApi } from '@/features/residency/api';
import { ChangePasswordModal } from '@/features/staff/ChangePasswordModal';
import { toast } from '@/lib/toast';

function initials(name: string): string {
  const words = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  const last = words[words.length - 1] ?? '';
  const first = words.length > 1 ? words[0] : '';
  return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase() || 'BM';
}

export const Topbar: React.FC<{ onOpenMenu: () => void }> = ({ onOpenMenu }) => {
  const navigate = useNavigate();
  const { role, setRole, logout, mockMode, toggleMockMode, currentStaffName } = useRole();
  const [quickCode, setQuickCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);

  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickCode.trim();
    if (!q) return;
    setSearching(true);
    try {
      const res = await residencyApi.getApartments({ code: q, page: 0, size: 5 });
      const exact = res.items.find((a) => a.code.toLowerCase() === q.toLowerCase()) || res.items[0];
      if (exact) {
        navigate(`/residency/apartments/${exact.id}`);
        setQuickCode('');
      } else {
        toast.warning('Không tìm thấy căn hộ', `Không có căn hộ khớp mã "${q}".`);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="-ml-1 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Mở menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={handleQuickSearch} className="relative hidden w-full max-w-sm sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={quickCode}
            onChange={(e) => setQuickCode(e.target.value)}
            placeholder="Tìm căn hộ theo mã, ví dụ P501"
            disabled={searching}
            aria-label="Tìm nhanh căn hộ"
            className="w-full rounded-xl border border-slate-200 bg-slate-100/70 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleMockMode}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
              mockMode
                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
            title={mockMode ? 'Đang dùng dữ liệu mẫu. Bấm để kết nối máy chủ' : 'Đang kết nối máy chủ. Bấm để dùng dữ liệu mẫu'}
          >
            {mockMode ? <Database className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{mockMode ? 'Dữ liệu mẫu' : 'Máy chủ'}</span>
          </button>

          {mockMode && (
            <label className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 md:flex" title="Xem giao diện theo vai trò">
              <UserCog className="h-4 w-4 text-slate-400" />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RoleCode)}
                className="cursor-pointer bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
                aria-label="Bộ chuyển đổi vai trò thử nghiệm"
              >
                <option value="ADMIN">Trưởng Ban quản trị</option>
                <option value="ACCOUNTANT">Kế toán</option>
                <option value="CASHIER">Thủ quỹ</option>
                <option value="RESIDENT_OFFICER">Cán bộ dân cư</option>
              </select>
            </label>
          )}

          <div className="hidden items-center gap-2.5 border-l border-slate-200 pl-3 lg:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white shadow-sm">
              {initials(currentStaffName)}
            </div>
            <div className="max-w-[160px] text-xs leading-tight">
              <div className="truncate font-semibold text-slate-800">{currentStaffName}</div>
              <div className="truncate text-[11px] text-slate-500">{ROLE_LABELS[role]?.label ?? role}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPwModalOpen(true)}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            title="Đổi mật khẩu"
            aria-label="Đổi mật khẩu"
          >
            <KeyRound className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </>
  );
};
