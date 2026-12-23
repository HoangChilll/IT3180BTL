import { apiClient } from '@/lib/axios';
import type { ChangePasswordCommand, LoginCommand, SessionDTO } from '@/types/api';

/** Đăng nhập, đăng xuất và đổi mật khẩu: gọi backend thật. */
export const authLive = {
  /**
   * UC001 / US-01 · Đăng nhập theo 09-sequence-dang-nhap.svg
   * - Kiểm tra khóa hành chính (status === 'LOCKED') và khóa tạm (lockedUntil > now)
   * - Sai mật khẩu 5 lần -> khóa tạm 15 phút (COMMIT bộ đếm trước khi trả lỗi)
   * - Đúng mật khẩu -> reset failedAttempts, xóa lockedUntil, cập nhật lastLoginAt, trả SessionDTO (không chứa passwordHash)
   */
  async login(command: LoginCommand): Promise<SessionDTO> {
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
  async changePassword(_username: string, command: ChangePasswordCommand): Promise<void> {
    await apiClient.post('/auth/change-password', command, {
      // Form đổi mật khẩu tự hiển thị lỗi
      ...({ suppressErrorToast: true } as Record<string, unknown>),
    });
  },

  /**
   * UC001 / US-01 · Đăng xuất
   */
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout', undefined, {
        ...({ suppressErrorToast: true } as Record<string, unknown>),
      });
    } catch {
      // Mất kết nối: vẫn kết thúc phiên phía giao diện.
    }
  },
};
