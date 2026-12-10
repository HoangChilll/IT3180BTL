import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, KeyRound, LogOut, Search, UserCog, Wifi } from 'lucide-react';
import { useRole } from '@/context/RoleContext';
import type { RoleCode } from '@/types/api';
import { residencyService } from '@/services/residencyService';
import { ChangePasswordModal } from '@/features/auth/ChangePasswordModal';
import { toast } from '@/lib/toast';

export const Topbar: React.FC = () => {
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
      const res = await residencyService.getApartments({ code: q, page: 0, size: 5 });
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
      <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-6 flex items-center justify-between gap-4">
        {/* Quick apartment search */}
        <form onSubmit={handleQuickSearch} className="relative w-full max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={quickCode}
            onChange={(e) => setQuickCode(e.target.value)}
            placeholder="Tìm nhanh mã căn hộ (VD: A-1201, B-0805)..."
            disabled={searching}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 transition"
          />
        </form>

        {/* Right controls: Mock Toggle, Role Switcher (4 vai trò UML), Change Password & Logout */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleMockMode}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              mockMode
                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
            title="Chuyển đổi giữa Dữ liệu mẫu (Mock) và Backend API thật"
          >
            {mockMode ? <Database className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
            <span>{mockMode ? 'Mock Data' : 'Live API'}</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
            <UserCog className="h-4 w-4 text-indigo-700" />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RoleCode)}
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              aria-label="Bộ chuyển đổi vai trò thử nghiệm"
            >
              <option value="ADMIN">ADMIN · Trưởng BQT</option>
              <option value="ACCOUNTANT">ACCOUNTANT · Kế toán</option>
              <option value="CASHIER">CASHIER · Thủ quỹ</option>
              <option value="RESIDENCY_OFFICER">RESIDENCY_OFFICER · Dân cư</option>
            </select>
          </div>

          <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="h-8 w-8 rounded-full bg-indigo-900 text-white text-xs font-bold flex items-center justify-center">
              {role.slice(0, 2)}
            </div>
            <div className="text-xs leading-tight">
              <div className="font-semibold text-slate-800">{currentStaffName}</div>
              <div className="text-[11px] text-slate-500">Ban Quản trị BlueMoon</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPwModalOpen(true)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-700 transition"
            title="Đổi mật khẩu (US-02)"
            aria-label="Đổi mật khẩu"
          >
            <KeyRound className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 transition"
            title="Đăng xuất (US-01)"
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
