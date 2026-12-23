import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { RoleCode, SessionDTO } from '@/types/api';
import { isMockEnabled, onSessionExpired, setMockEnabled } from '@/lib/axios';
import { authService } from '@/services/authService';
import { toast } from '@/lib/toast';

interface RoleContextValue {
  session: SessionDTO | null;
  /** true khi đang hỏi backend xem phiên lưu trên trình duyệt còn hiệu lực không */
  checkingSession: boolean;
  role: RoleCode;
  /** Đổi vai trò thử nghiệm, chỉ dùng được với dữ liệu mẫu */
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

/** Phiên đã lưu, bỏ qua nếu thuộc nguồn dữ liệu khác (dữ liệu mẫu hoặc máy chủ) với nguồn đang chọn. */
function readSavedSession(): SessionDTO | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as SessionDTO | null;
    return saved && Boolean(saved.live) !== isMockEnabled() ? saved : null;
  } catch {
    return null;
  }
}

const RoleContext = createContext<RoleContextValue | null>(null);

export const RoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [session, setSessionState] = useState<SessionDTO | null>(readSavedSession);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(session?.live));
  const [mockMode, setMockMode] = useState<boolean>(() => isMockEnabled());

  const storeSession = (next: SessionDTO | null) => {
    setSessionState(next);
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  };

  const setSession = (next: SessionDTO | null) => {
    // Dữ liệu đã tải thuộc về người dùng trước
    queryClient.clear();
    storeSession(next);
  };

  // Mở lại trang: phiên thật nằm ở cookie phía máy chủ, nên hỏi lại backend (vai trò có thể đã đổi).
  useEffect(() => {
    if (!checkingSession) return;
    authService
      .me()
      .then(storeSession)
      .catch(() => {
        // 401 đã được onSessionExpired xử lý; lỗi mạng thì giữ phiên để thử lại
      })
      .finally(() => setCheckingSession(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () =>
      onSessionExpired(() => {
        if (!localStorage.getItem(SESSION_KEY)) return;
        setSession(null);
        toast.warning('Phiên làm việc đã kết thúc', 'Vui lòng đăng nhập lại.');
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const setRole = (next: RoleCode) => {
    if (!mockMode) return;
    setSession(DEMO_SESSIONS[next]);
    toast.info('Đã chuyển vai trò thử nghiệm', `Đang xem với quyền ${next}`);
  };

  const logout = async () => {
    await authService.logout();
    setSession(null);
    toast.info('Đã đăng xuất', 'Phiên làm việc đã kết thúc.');
  };

  const toggleMockMode = () => {
    const next = !mockMode;
    // Phiên của dữ liệu mẫu không dùng được với máy chủ và ngược lại
    if (session?.live) void authService.logout();
    setSession(null);
    setMockEnabled(next);
    setMockMode(next);
    toast.info(
      next ? 'Đã bật chế độ Dữ liệu mẫu (Mock)' : 'Đã chuyển sang chế độ Backend API thật',
      'Đăng nhập lại để tiếp tục.',
    );
  };

  const role: RoleCode = session?.roleCode ?? 'CASHIER';

  return (
    <RoleContext.Provider
      value={{
        session,
        checkingSession,
        role,
        setRole,
        setSession,
        logout,
        mockMode,
        toggleMockMode,
        currentStaffName: session?.fullName ?? '',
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
