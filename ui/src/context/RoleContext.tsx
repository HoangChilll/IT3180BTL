import React, { createContext, useContext, useEffect, useState } from 'react';
import type { RoleCode, SessionDTO } from '@/types/api';
import { isMockEnabled, setMockEnabled } from '@/lib/axios';
import { authService, findLiveStaffByRole } from '@/services/authService';
import { toast } from '@/lib/toast';

interface RoleContextValue {
  session: SessionDTO | null;
  role: RoleCode;
  setRole: (role: RoleCode) => void;
  setSession: (session: SessionDTO | null) => void;
  logout: () => Promise<void>;
  mockMode: boolean;
  toggleMockMode: () => void;
  currentStaffName: string;
}

const DEMO_SESSIONS: Record<RoleCode, SessionDTO> = {
  ADMIN: {
    userId: 1,
    username: 'admin.quan',
    fullName: 'Nguyễn Minh Quân (Trưởng BQT)',
    roleCode: 'ADMIN',
    lastLoginAt: '2026-12-10T08:15:00+07:00',
  },
  ACCOUNTANT: {
    userId: 2,
    username: 'kt.thuha',
    fullName: 'Trần Thị Thu Hà (Kế toán)',
    roleCode: 'ACCOUNTANT',
    lastLoginAt: '2026-12-10T09:05:00+07:00',
  },
  CASHIER: {
    userId: 5,
    username: 'tq.lananh',
    fullName: 'Hoàng Lan Anh (Thủ quỹ)',
    roleCode: 'CASHIER',
    lastLoginAt: '2026-12-10T08:50:00+07:00',
  },
  RESIDENT_OFFICER: {
    userId: 3,
    username: 'dc.hoangnam',
    fullName: 'Lê Hoàng Nam (Cán bộ dân cư)',
    roleCode: 'RESIDENT_OFFICER',
    lastLoginAt: '2026-12-09T17:20:00+07:00',
  },
};

const SESSION_KEY = 'bluemoon_session';

const RoleContext = createContext<RoleContextValue | null>(null);

export const RoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSessionState] = useState<SessionDTO | null>(() => {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === 'null') return null;
    if (raw) {
      try {
        return JSON.parse(raw) as SessionDTO;
      } catch {
        // fallback to default demo session
      }
    }
    const savedRole = (localStorage.getItem('bluemoon_demo_role') as RoleCode | null) || 'ADMIN';
    return DEMO_SESSIONS[savedRole] ?? DEMO_SESSIONS.ADMIN;
  });

  const [mockMode, setMockMode] = useState<boolean>(() => isMockEnabled());

  const setSession = (next: SessionDTO | null) => {
    setSessionState(next);
    if (next) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      localStorage.setItem('bluemoon_demo_role', next.roleCode);
    } else {
      localStorage.setItem(SESSION_KEY, 'null');
    }
  };

  // Live API: gắn phiên với một cán bộ có thật theo vai trò để backend ghi đúng người thao tác.
  const resolveSession = async (next: RoleCode, useMock: boolean): Promise<SessionDTO> => {
    if (useMock) return DEMO_SESSIONS[next];
    try {
      const live = await findLiveStaffByRole(next);
      if (live) return live;
      toast.info('Chưa có cán bộ thuộc vai trò này', 'Đang dùng phiên thử nghiệm, backend sẽ ghi người thao tác mặc định.');
    } catch {
      // lỗi đã được thông báo qua toast của axios
    }
    return DEMO_SESSIONS[next];
  };

  const setRole = (next: RoleCode) => {
    void resolveSession(next, mockMode).then((resolved) => {
      setSession(resolved);
      toast.info('Đã chuyển vai trò thử nghiệm', `Đang xem với quyền ${next}`);
    });
  };

  // Phiên thử nghiệm dựng sẵn khi mở trang: ở Live API thì đổi sang cán bộ thật cùng vai trò.
  useEffect(() => {
    if (!session || mockMode === Boolean(!session.live)) return;
    let cancelled = false;
    void resolveSession(session.roleCode, mockMode).then((resolved) => {
      if (!cancelled) setSession(resolved);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockMode]);

  const logout = async () => {
    await authService.logout();
    setSession(null);
    toast.info('Đã đăng xuất', 'Phiên làm việc đã kết thúc.');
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

  const role: RoleCode = session?.roleCode ?? 'ADMIN';

  return (
    <RoleContext.Provider
      value={{
        session,
        role,
        setRole,
        setSession,
        logout,
        mockMode,
        toggleMockMode,
        currentStaffName: session?.fullName ?? DEMO_SESSIONS[role].fullName,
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
