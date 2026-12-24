import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Check, KeyRound, Lock, Moon, ShieldCheck } from 'lucide-react';
import { authApi } from '@/features/staff/api';
import { AppApiError } from '@/lib/axios';
import { useRole } from '@/features/staff/RoleContext';
import { toast } from '@/lib/toast';

const QUICK_ACCOUNTS = [
  { username: 'admin.quan', label: 'Trưởng BQT (ADMIN)' },
  { username: 'kt.thuha', label: 'Kế toán (ACCOUNTANT)' },
  { username: 'tq.lananh', label: 'Thủ quỹ (CASHIER)' },
  { username: 'dc.hoangnam', label: 'Cán bộ dân cư (RESIDENT_OFFICER)' },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setSession, mockMode, toggleMockMode } = useRole();

  const [username, setUsername] = useState(mockMode ? 'admin.quan' : '');
  const [password, setPassword] = useState(mockMode ? 'BlueMoon2026' : '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLocked(false);
    setLoading(true);
    try {
      const session = await authApi.login({ username, password });
      setSession(session);
      toast.success('Đăng nhập thành công', `Xin chào ${session.fullName}`);
      navigate(session.roleCode === 'CASHIER' ? '/collections/counter' : '/', { replace: true });
    } catch (err) {
      if (err instanceof AppApiError) {
        setErrorMsg(err.message);
        setIsLocked(err.status === 423);
      } else {
        setErrorMsg('Không thể đăng nhập. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      {/* Cột giới thiệu (ẩn trên điện thoại) */}
      <aside className="relative hidden overflow-hidden bm-sidebar p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-40 -left-24 h-[26rem] w-[26rem] rounded-full bg-violet-600/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-600 shadow-lg ring-1 ring-white/20">
            <Moon className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">BlueMoon</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Quản lý chung cư gọn gàng, minh bạch từng khoản thu.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
            Cư dân, sổ hộ khẩu, hóa đơn phí, thu tiền và báo cáo tài chính trong một hệ thống dành cho Ban Quản trị.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-slate-300">
            {[
              'Hồ sơ căn hộ, nhân khẩu và biến động cư trú',
              'Lập hóa đơn theo đơn giá, thu tiền không lo trùng',
              'Báo cáo công nợ, đối chiếu thu phí, xuất Excel và PDF',
            ].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-400/15 text-indigo-300">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} BlueMoon · Ban Quản trị chung cư</p>
      </aside>

      {/* Cột đăng nhập */}
      <div className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg">
              <Moon className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-slate-900">BlueMoon</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Đăng nhập</h1>
          <p className="mt-1.5 text-sm text-slate-500">Dùng tài khoản cán bộ do Ban Quản trị cấp.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {errorMsg && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
                isLocked
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {isLocked ? (
                <Lock className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="login-username" className="bm-label">Tên đăng nhập</label>
            <input
              id="login-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tên đăng nhập"
              autoComplete="username"
              required
              className="bm-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="bm-label">Mật khẩu</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="bm-input"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Nhập sai mật khẩu 5 lần liên tiếp, tài khoản sẽ bị tạm khóa 15 phút.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bm-btn-primary w-full py-2.5 text-sm font-semibold"
          >
            <KeyRound className="h-4 w-4" />
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Nguồn dữ liệu: <b>{mockMode ? 'Dữ liệu mẫu (Mock)' : 'Backend API thật'}</b>
            </span>
            <button type="button" onClick={() => {
                toggleMockMode();
                setUsername('');
                setPassword('');
                setErrorMsg(null);
              }} className="font-semibold text-indigo-700 hover:underline">
              {mockMode ? 'Chuyển sang Live API' : 'Chuyển sang Mock'}
            </button>
          </div>

          {/* Quick demo accounts */}
          {mockMode && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              Tài khoản dùng thử (mật khẩu BlueMoon2026)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword('BlueMoon2026');
                    setErrorMsg(null);
                  }}
                  className="text-left rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 transition"
                >
                  <div className="font-semibold text-indigo-900">{acc.username}</div>
                  <div className="text-slate-500 truncate">{acc.label}</div>
                </button>
              ))}
            </div>
          </div>
          )}
        </form>
        </div>
      </div>
    </div>
  );
};
