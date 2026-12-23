import { AppApiError } from '@/lib/axios';
import { nowISODateTime } from '@/lib/format';
import { mockDb, mockRoles, paginate } from '@/mock/db';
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
import { authLive, type staffLive } from './api.live';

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

const MAX_FAILED_ATTEMPTS = 5;

const TEMP_LOCK_MINUTES = 15;

/** Đăng nhập, đăng xuất và đổi mật khẩu: dữ liệu mẫu trong trình duyệt, không cần backend. */
export const authMock: typeof authLive = {
  async login(command: LoginCommand): Promise<SessionDTO> {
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
  },

  // Chỉ dùng với backend thật
  me: authLive.me,

  async changePassword(username: string, command: ChangePasswordCommand): Promise<void> {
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
  },

  async logout(): Promise<void> {
    await delay(100);
    return;
  },
};
