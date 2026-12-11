import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, Lock, Moon, ShieldCheck } from 'lucide-react';
import { authService } from '@/services/authService';
import { AppApiError } from '@/lib/axios';
import { useRole } from '@/context/RoleContext';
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

  const [username, setUsername] = useState('admin.quan');
  const [password, setPassword] = useState('BlueMoon2026');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLocked(false);
    setLoading(true);
    try {
      const session = await authService.login({ username, password });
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
    <div className="min-h-screen bg-gradient-to-br from-bluemoon-950 via-bluemoon-900 to-indigo-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
        <div className="bg-bluemoon-900 px-6 py-6 text-white flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg">
            <Moon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">BlueMoon Admin</h1>
            <p className="text-xs text-indigo-200">
              Hệ thống Quản trị Chung cư · UC001 / US-01
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
            <label className="bm-label">Tên đăng nhập</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin.quan"
              required
              className="bm-input"
            />
          </div>

          <div>
            <label className="bm-label">Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="bm-input"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Bảo mật UML: Nhập sai mật khẩu 5 lần liên tiếp sẽ tự động tạm khóa 15 phút.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bm-btn-primary w-full py-2.5 text-sm font-semibold"
          >
            <KeyRound className="h-4 w-4" />
            {loading ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Nguồn dữ liệu: <b>{mockMode ? 'Dữ liệu mẫu (Mock)' : 'Backend API thật'}</b>
            </span>
            <button type="button" onClick={toggleMockMode} className="font-semibold text-indigo-700 hover:underline">
              {mockMode ? 'Chuyển sang Live API' : 'Chuyển sang Mock'}
            </button>
          </div>

          {!mockMode && (
            <p className="rounded-lg border border-sky-200 bg-sky-50 p-2.5 text-[11px] text-sky-900">
              Backend chưa có API xác thực. Ở chế độ Live API, hệ thống chỉ kiểm tra tài khoản cán bộ có tồn tại và
              chưa bị khóa, chưa kiểm tra mật khẩu.
            </p>
          )}

          {/* Quick demo accounts */}
          {mockMode && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              Điền nhanh tài khoản mẫu (MK: BlueMoon2026)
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
  );
};
