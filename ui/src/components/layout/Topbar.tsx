import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { useRole } from '@/features/staff/RoleContext';
import type { RoleCode } from '@/features/staff/types';
import { residencyApi } from '@/features/residency/api';
import { ROLE_LABELS } from '@/lib/labels';
import { toast } from '@/lib/toast';
import { runReported } from '@/lib/withMock';

export const Topbar: React.FC<{ onOpenMenu: () => void }> = ({ onOpenMenu }) => {
  const navigate = useNavigate();
  const { role, setRole, mockMode, toggleMockMode } = useRole();
  const [quickCode, setQuickCode] = useState('');
  const [searching, setSearching] = useState(false);

  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickCode.trim();
    if (!q) return;
    setSearching(true);
    await runReported(async () => {
      const res = await residencyApi.getApartments({ code: q, page: 0, size: 5 });
      // Chỉ tự mở khi chắc chắn đúng căn: khớp cả mã, hoặc chỉ có một kết quả
      const match =
        res.items.find((a) => a.code.toLowerCase() === q.toLowerCase()) ??
        (res.totalElements === 1 ? res.items[0] : undefined);
      if (match) {
        navigate(`/residency/apartments/${match.id}`);
        setQuickCode('');
      } else if (res.totalElements > 1) {
        navigate(`/residency/apartments?code=${encodeURIComponent(q)}`);
        setQuickCode('');
      } else {
        toast.warning('Không tìm thấy căn hộ', `Không có căn hộ nào có mã chứa "${q}".`);
      }
    });
    setSearching(false);
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-ink-200 bg-white px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        className="-ml-1 rounded p-1.5 text-ink-700 hover:bg-ink-100 lg:hidden"
        aria-label="Mở menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form onSubmit={handleQuickSearch} className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="search"
          value={quickCode}
          onChange={(e) => setQuickCode(e.target.value)}
          placeholder="Mở căn hộ theo mã"
          readOnly={searching}
          aria-label="Mở căn hộ theo mã"
          className="bm-input pl-8"
        />
      </form>

      <div className="ml-auto flex shrink-0 items-center gap-4 text-[13px] text-ink-600">
        {mockMode && (
          <label className="hidden items-center gap-2 md:flex">
            Xem với vai trò
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RoleCode)}
              className="bm-select w-auto"
            >
              {Object.entries(ROLE_LABELS).map(([code, meta]) => (
                <option key={code} value={code}>
                  {meta.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          onClick={toggleMockMode}
          className="bm-link"
          title={mockMode ? 'Chuyển sang dữ liệu máy chủ' : 'Chuyển sang dữ liệu mẫu'}
        >
          {mockMode ? 'Dữ liệu mẫu' : 'Dữ liệu máy chủ'}
        </button>
      </div>
    </header>
  );
};
