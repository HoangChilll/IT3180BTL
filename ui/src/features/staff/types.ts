/** Kiểu dữ liệu của API đăng nhập và cán bộ (A01–A06). Tên và chữ hoa, chữ thường phải khớp backend. */
import type { ISODateTime, Id, PageQuery } from '@/lib/types';

export type RoleCode = 'ADMIN' | 'ACCOUNTANT' | 'CASHIER' | 'RESIDENT_OFFICER';
export type AccountStatus = 'ACTIVE' | 'LOCKED';

// A01
export interface RoleResponse {
  code: RoleCode;
  name: string;
}

// A02
export interface StaffListQuery extends PageQuery {
  q?: string;
  roleCode?: RoleCode;
  status?: AccountStatus;
}

export interface StaffRow {
  id: Id;
  username: string;
  fullName: string;
  roleCode: RoleCode;
  status: AccountStatus;
}

// A03
export interface StaffDetail extends StaffRow {
  email: string | null;
  phone: string | null;
  failedAttempts?: number;
  lockedUntil?: ISODateTime | null;
  lockedReason: string | null;
  createdAt: ISODateTime;
  lastLoginAt: ISODateTime | null;
}

// UC001 / US-01 & US-02 · Phiên đăng nhập (SessionDTO không chứa passwordHash)
export interface SessionDTO {
  userId: Id;
  username: string;
  fullName: string;
  roleCode: RoleCode;
  lastLoginAt: ISODateTime | null;
  /** true khi phiên gắn với tài khoản cán bộ có thật trên backend (chế độ Live API) */
  live?: boolean;
}

export interface LoginCommand {
  username: string;
  password: string;
}

export interface ChangePasswordCommand {
  oldPassword: string;
  newPassword: string;
}

// A04
export interface CreateStaff {
  username: string;
  initialPassword: string;
  fullName: string;
  roleCode: RoleCode;
  email?: string;
  phone?: string;
}

// A05
export interface UpdateStaff {
  fullName?: string;
  roleCode?: RoleCode;
  email?: string | null;
  phone?: string | null;
}

// A06
export interface UpdateStaffStatus {
  status: AccountStatus;
  reason?: string;
}
