import { apiClient } from '@/lib/axios';
import type {
  ChangePasswordCommand,
  CreateStaff,
  LoginCommand,
  RoleResponse,
  SessionDTO,
  StaffDetail,
  StaffListQuery,
  StaffRow,
  UpdateStaff,
  UpdateStaffStatus,
} from '@/features/staff/types';
import type { Id, Page } from '@/lib/types';

/** Tài khoản cán bộ (A01–A06) và đặt lại mật khẩu: gọi backend thật. */
export const staffLive = {
  // ==========================================================================
  // Tài khoản cán bộ (A01–A06)
  // ==========================================================================

  // A01 · GET /admin/roles
  async getRoles(): Promise<RoleResponse[]> {
    const { data } = await apiClient.get<RoleResponse[]>('/admin/roles');
    return data;
  },

  // A02 · GET /admin/users
  async getStaffList(query: StaffListQuery = {}): Promise<Page<StaffRow>> {
    const { data } = await apiClient.get<Page<StaffRow>>('/admin/users', { params: query });
    return data;
  },

  // A03 · GET /admin/users/{id}
  async getStaffDetail(id: Id): Promise<StaffDetail> {
    const { data } = await apiClient.get<StaffDetail>(`/admin/users/${id}`);
    return data;
  },

  // A04 · POST /admin/users
  async createStaff(payload: CreateStaff): Promise<StaffDetail> {
    const { data } = await apiClient.post<StaffDetail>('/admin/users', payload);
    return data;
  },

  // A05 · PATCH /admin/users/{id}
  async updateStaff(id: Id, payload: UpdateStaff): Promise<StaffDetail> {
    const { data } = await apiClient.patch<StaffDetail>(`/admin/users/${id}`, payload);
    return data;
  },

  // A06 · PATCH /admin/users/{id}/status
  async updateStaffStatus(id: Id, payload: UpdateStaffStatus): Promise<StaffDetail> {
    const { data } = await apiClient.patch<StaffDetail>(`/admin/users/${id}/status`, payload);
    return data;
  },

  // POST /admin/users/{id}/password-reset
  async resetStaffPassword(id: Id, newPassword: string): Promise<void> {
    await apiClient.post(`/admin/users/${id}/password-reset`, { newPassword });
  },
};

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
