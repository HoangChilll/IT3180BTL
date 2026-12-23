import { AppApiError } from '@/lib/axios';
import { nowISODateTime } from '@/lib/format';
import { mockDb, mockRoles, paginate } from '@/mock/db';
import type {
  CreateStaff,
  Id,
  Page,
  RoleResponse,
  StaffDetail,
  StaffListQuery,
  StaffRow,
  UpdateStaff,
  UpdateStaffStatus,
} from '@/types/api';
import type { staffLive } from './api.live';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

/** Tài khoản cán bộ (A01–A06) và đặt lại mật khẩu: dữ liệu mẫu trong trình duyệt, không cần backend. */
export const staffMock: typeof staffLive = {
  // ==========================================================================
  // Tài khoản cán bộ (A01–A06)
  // ==========================================================================

  // A01 · GET /admin/roles
  async getRoles(): Promise<RoleResponse[]> {
    await delay();
    return mockRoles;
  },

  // A02 · GET /admin/users
  async getStaffList(query: StaffListQuery = {}): Promise<Page<StaffRow>> {
    await delay();
    let list = [...mockDb.staff];
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter(
        (u) => u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q),
      );
    }
    if (query.roleCode) list = list.filter((u) => u.roleCode === query.roleCode);
    if (query.status) list = list.filter((u) => u.status === query.status);
    return paginate(
      list.map(({ id, username, fullName, roleCode, status }) => ({
        id,
        username,
        fullName,
        roleCode,
        status,
      })),
      query.page,
      query.size,
    );
  },

  // A03 · GET /admin/users/{id}
  async getStaffDetail(id: Id): Promise<StaffDetail> {
    await delay();
    const user = mockDb.staff.find((u) => u.id === id);
    if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
    return user;
  },

  // A04 · POST /admin/users
  async createStaff(payload: CreateStaff): Promise<StaffDetail> {
    await delay();
    if (mockDb.staff.some((u) => u.username.toLowerCase() === payload.username.toLowerCase())) {
      throw new AppApiError(409, 'USERNAME_EXISTS', 'Tên đăng nhập đã tồn tại trong hệ thống.');
    }
    const created: StaffDetail = {
      id: ++mockDb.nextId,
      username: payload.username,
      fullName: payload.fullName,
      roleCode: payload.roleCode,
      status: 'ACTIVE',
      email: payload.email || null,
      phone: payload.phone || null,
      lockedReason: null,
      createdAt: nowISODateTime(),
      lastLoginAt: null,
    };
    mockDb.staff.unshift(created);
    mockDb.passwords.set(created.username, payload.initialPassword);
    return created;
  },

  // A05 · PATCH /admin/users/{id}
  async updateStaff(id: Id, payload: UpdateStaff): Promise<StaffDetail> {
    await delay();
    const user = mockDb.staff.find((u) => u.id === id);
    if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
    Object.assign(user, payload);
    return { ...user };
  },

  // A06 · PATCH /admin/users/{id}/status
  async updateStaffStatus(id: Id, payload: UpdateStaffStatus): Promise<StaffDetail> {
    await delay();
    const user = mockDb.staff.find((u) => u.id === id);
    if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
    if (payload.status === 'LOCKED' && !payload.reason?.trim()) {
      throw new AppApiError(400, 'REASON_REQUIRED', 'Vui lòng nhập lý do khóa tài khoản.');
    }
    user.status = payload.status;
    user.lockedReason = payload.status === 'LOCKED' ? payload.reason!.trim() : null;
    return { ...user };
  },

  // POST /admin/users/{id}/password-reset
  async resetStaffPassword(id: Id, newPassword: string): Promise<void> {
    await delay();
    const user = mockDb.staff.find((u) => u.id === id);
    if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
    mockDb.passwords.set(user.username, newPassword);
    user.failedAttempts = 0;
    user.lockedUntil = null;
    return;
  },
};
