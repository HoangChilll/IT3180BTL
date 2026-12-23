import { apiClient } from '@/lib/axios';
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
