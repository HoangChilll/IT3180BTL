import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { NightBuildings } from '@/features/staff/NightBuildings';
import { authApi } from '@/features/staff/api';
import { AppApiError } from '@/lib/axios';
import { useRole } from '@/features/staff/RoleContext';

const SAMPLE_PASSWORD = 'BlueMoon2026';
const SAMPLE_ACCOUNTS = [
  { username: 'admin.quan', label: 'Trưởng Ban quản trị' },
  { username: 'kt.thuha', label: 'Kế toán' },
  { username: 'tq.lananh', label: 'Thủ quỹ' },
  { username: 'dc.hoangnam', label: 'Cán bộ dân cư' },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { session, setSession, mockMode, toggleMockMode } = useRole();

  const [username, setUsername] = useState(mockMode ? SAMPLE_ACCOUNTS[0].username : '');
  const [password, setPassword] = useState(mockMode ? SAMPLE_PASSWORD : '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Đã đăng nhập mà mở lại /login thì về trang chính; `loading` để không tranh với lệnh chuyển trang bên dưới
  if (session && !loading) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const next = await authApi.login({ username, password });
      setSession(next);
      navigate(next.roleCode === 'CASHIER' ? '/collections/counter' : '/', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof AppApiError ? err.message : 'Không đăng nhập được. Vui lòng thử lại.');
      setLoading(false);
    }
  };

  const switchSource = () => {
    const nextMock = !mockMode;
    toggleMockMode();
    setUsername(nextMock ? SAMPLE_ACCOUNTS[0].username : '');
    setPassword(nextMock ? SAMPLE_PASSWORD : '');
    setErrorMsg(null);
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative hidden bg-brand-900 lg:block">
        <NightBuildings className="absolute inset-0 h-full w-full" />
      </div>

      <main className="flex items-center px-6 py-10 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm lg:mx-0">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <span className="text-lg font-semibold text-ink-900 [font-stretch:112%]">BlueMoon</span>
          </div>
          <h1 className="mt-8 text-[28px] font-semibold leading-tight text-ink-900">Quản lý chung cư BlueMoon</h1>
          <p className="mt-2 text-ink-600">Đăng nhập bằng tài khoản cán bộ do Ban quản trị cấp.</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {errorMsg && (
              <p role="alert" className="rounded-md bg-bad-50 px-3 py-2.5 text-[13px] leading-relaxed text-bad-800">
                {errorMsg}
              </p>
            )}
            <div>
              <label htmlFor="login-username" className="bm-label">
                Tên đăng nhập
              </label>
              <input
                id="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                className="bm-input h-10"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="bm-label">
                Mật khẩu
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                aria-describedby="login-hint"
                className="bm-input h-10"
              />
              <p id="login-hint" className="mt-1.5 text-[13px] text-ink-500">
                Sai 5 lần liên tiếp, tài khoản bị tạm khóa 15 phút.
              </p>
            </div>
            <button type="submit" disabled={loading} className="bm-btn-primary h-10 w-full">
              {loading ? 'Đang đăng nhập' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-8 border-t border-ink-200 pt-4">
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="font-medium text-ink-800">{mockMode ? 'Dữ liệu mẫu' : 'Dữ liệu máy chủ'}</span>
              <button type="button" onClick={switchSource} className="bm-link">
                {mockMode ? 'Dùng dữ liệu máy chủ' : 'Dùng dữ liệu mẫu'}
              </button>
            </div>
            {mockMode && (
              <>
                <p className="mt-1 text-[13px] text-ink-500">Chọn một tài khoản để dùng thử, mật khẩu {SAMPLE_PASSWORD}.</p>
                <ul className="mt-2">
                  {SAMPLE_ACCOUNTS.map((acc) => (
                    <li key={acc.username}>
                      <button
                        type="button"
                        onClick={() => {
                          setUsername(acc.username);
                          setPassword(SAMPLE_PASSWORD);
                          setErrorMsg(null);
                        }}
                        className="-mx-2 flex w-[calc(100%+1rem)] items-baseline justify-between gap-3 rounded px-2 py-1.5 text-left text-[13px] hover:bg-ink-50"
                      >
                        <span className="font-medium text-ink-900">{acc.username}</span>
                        <span className="text-ink-500">{acc.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
