import { apiClient, AppApiError, isMockEnabled } from '@/lib/axios';
import { nowISODateTime } from '@/lib/format';
import { mockDb } from '@/services/mock/db';
import type { ChangePasswordCommand, LoginCommand, SessionDTO } from '@/types/api';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

const MAX_FAILED_ATTEMPTS = 5;
const TEMP_LOCK_MINUTES = 15;

export const authService = {
  /**
   * UC001 / US-01 · Đăng nhập theo 09-sequence-dang-nhap.svg
   * - Kiểm tra khóa hành chính (status === 'LOCKED') và khóa tạm (lockedUntil > now)
   * - Sai mật khẩu 5 lần -> khóa tạm 15 phút (COMMIT bộ đếm trước khi trả lỗi)
   * - Đúng mật khẩu -> reset failedAttempts, xóa lockedUntil, cập nhật lastLoginAt, trả SessionDTO (không chứa passwordHash)
   */
  async login(command: LoginCommand): Promise<SessionDTO> {
    if (isMockEnabled()) {
      await delay();
      const uname = command.username.trim().toLowerCase();
      const user = mockDb.staff.find((u) => u.username.toLowerCase() === uname);

      if (!user) {
        throw new AppApiError(401, 'INVALID_CREDENTIALS', 'Sai tên đăng nhập hoặc mật khẩu.');
      }

      if (user.status === 'LOCKED') {
        throw new AppApiError(
          423,
          'ACCOUNT_LOCKED',
          `Tài khoản đang bị khóa hành chính${user.lockedReason ? `: ${user.lockedReason}` : '.'}`,
        );
      }

      const now = Date.now();
      if (user.lockedUntil) {
        const untilMs = new Date(user.lockedUntil).getTime();
        if (untilMs > now) {
          const remainMin = Math.max(1, Math.ceil((untilMs - now) / 60000));
          throw new AppApiError(
            423,
            'ACCOUNT_TEMP_LOCKED',
            `Tài khoản đang bị tạm khóa do nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau ${remainMin} phút.`,
          );
        }
        // Hết khóa tạm -> reset bộ đếm
        user.failedAttempts = 0;
        user.lockedUntil = null;
      }

      const expectedPw = mockDb.passwords.get(user.username) ?? 'BlueMoon2026';
      if (command.password !== expectedPw) {
        const nextFailed = Math.min(MAX_FAILED_ATTEMPTS, (user.failedAttempts ?? 0) + 1);
        user.failedAttempts = nextFailed;

        if (nextFailed >= MAX_FAILED_ATTEMPTS) {
          const lockUntilDate = new Date(now + TEMP_LOCK_MINUTES * 60000);
          user.lockedUntil = lockUntilDate.toISOString();
          throw new AppApiError(
            423,
            'ACCOUNT_TEMP_LOCKED',
            `Bạn đã nhập sai mật khẩu ${MAX_FAILED_ATTEMPTS}/${MAX_FAILED_ATTEMPTS} lần. Tài khoản bị tạm khóa 15 phút.`,
          );
        }

        throw new AppApiError(
          401,
          'INVALID_CREDENTIALS',
          `Sai tên đăng nhập hoặc mật khẩu (lần sai ${nextFailed}/${MAX_FAILED_ATTEMPTS}).`,
        );
      }

      // Đăng nhập thành công
      user.failedAttempts = 0;
      user.lockedUntil = null;
      user.lastLoginAt = nowISODateTime();

      return {
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        roleCode: user.roleCode,
        lastLoginAt: user.lastLoginAt,
      };
    }

    const { data } = await apiClient.post<SessionDTO>('/auth/login', command, {
      ...({ suppressErrorToast: true } as Record<string, unknown>),
    });
    return { ...data, live: true };
  },

  /** Phiên hiện tại theo cookie của trình duyệt (chỉ dùng với backend thật). */
  async me(): Promise<SessionDTO> {
    const { data } = await apiClient.get<SessionDTO>('/auth/me');
    return { ...data, live: true };
  },

  /**
   * UC001 / US-02 · Đổi mật khẩu
   */
  async changePassword(username: string, command: ChangePasswordCommand): Promise<void> {
    if (isMockEnabled()) {
      await delay();
      const expected = mockDb.passwords.get(username) ?? 'BlueMoon2026';
      if (command.oldPassword !== expected) {
        throw new AppApiError(400, 'WRONG_OLD_PASSWORD', 'Mật khẩu hiện tại không chính xác.');
      }
      if (command.newPassword.length < 8 || !/[A-Za-z]/.test(command.newPassword) || !/[0-9]/.test(command.newPassword)) {
        throw new AppApiError(
          400,
          'WEAK_PASSWORD',
          'Mật khẩu mới phải có ít nhất 8 ký tự và bao gồm cả chữ cái lẫn chữ số.',
        );
      }
      mockDb.passwords.set(username, command.newPassword);
      return;
    }

    await apiClient.post('/auth/change-password', command, {
      // Form đổi mật khẩu tự hiển thị lỗi
      ...({ suppressErrorToast: true } as Record<string, unknown>),
    });
  },

  /**
   * UC001 / US-01 · Đăng xuất
   */
  async logout(): Promise<void> {
    if (isMockEnabled()) {
      await delay(100);
      return;
    }
    try {
      await apiClient.post('/auth/logout', undefined, {
        ...({ suppressErrorToast: true } as Record<string, unknown>),
      });
    } catch {
      // Mất kết nối: vẫn kết thúc phiên phía giao diện.
    }
  },
};
