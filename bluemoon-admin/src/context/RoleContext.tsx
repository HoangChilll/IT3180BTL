import React, { createContext, useContext, useState } from 'react';
import type { RoleCode } from '@/types/api';
import { isMockEnabled, setMockEnabled } from '@/lib/axios';
import { toast } from '@/lib/toast';

interface RoleContextValue {
  role: RoleCode;
  setRole: (role: RoleCode) => void;
  mockMode: boolean;
  toggleMockMode: () => void;
  currentStaffName: string;
}

const ROLE_STAFF_NAMES: Record<RoleCode, string> = {
  ADMIN: 'Nguyễn Minh Quân (QTV)',
  ACCOUNTANT: 'Trần Thị Thu Hà (Kế toán)',
  RESIDENCY_OFFICER: 'Lê Hoàng Nam (Cán bộ dân cư)',
};

const RoleContext = createContext<RoleContextValue | null>(null);

export const RoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRoleState] = useState<RoleCode>(() => {
    const saved = localStorage.getItem('bluemoon_demo_role') as RoleCode | null;
    return saved || 'ADMIN';
  });
  const [mockMode, setMockMode] = useState<boolean>(() => isMockEnabled());

  const setRole = (next: RoleCode) => {
    setRoleState(next);
    localStorage.setItem('bluemoon_demo_role', next);
    toast.info('Đã chuyển vai trò thử nghiệm', `Đang xem với quyền ${next}`);
  };

  const toggleMockMode = () => {
    const next = !mockMode;
    setMockEnabled(next);
    setMockMode(next);
    toast.info(
      next ? 'Đã bật chế độ Dữ liệu mẫu (Mock)' : 'Đã chuyển sang chế độ Backend API thật',
      next ? 'Mọi thao tác chạy trực tiếp trên dữ liệu giả lập.' : 'Đang gọi tới VITE_API_BASE_URL.',
    );
  };

  return (
    <RoleContext.Provider
      value={{
        role,
        setRole,
        mockMode,
        toggleMockMode,
        currentStaffName: ROLE_STAFF_NAMES[role],
      }}
    >
      {children}
    </RoleContext.Provider>
  );
};

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used within RoleProvider');
  return ctx;
}
