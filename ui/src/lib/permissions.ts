import type { RoleCode } from '@/features/staff/types';

/**
 * Quyền theo vai trò ở giao diện, trùng với ma trận trong backend (SecurityConfig.java).
 * Phần này chỉ để ẩn menu và nút không dùng được; backend mới là nơi chặn thật.
 */
const STAFF_ADMIN: RoleCode[] = ['ADMIN'];
const EVERYONE: RoleCode[] = ['ADMIN', 'ACCOUNTANT', 'CASHIER', 'RESIDENT_OFFICER'];
const RESIDENCY: RoleCode[] = ['ADMIN', 'RESIDENT_OFFICER'];
const BILLING: RoleCode[] = ['ADMIN', 'ACCOUNTANT'];
const VEHICLES: RoleCode[] = ['ADMIN', 'ACCOUNTANT', 'RESIDENT_OFFICER'];
const COLLECTIONS: RoleCode[] = ['ADMIN', 'ACCOUNTANT', 'CASHIER'];

export const PAGE_ROLES = {
  '/': EVERYONE,
  '/admin/staff': STAFF_ADMIN,
  '/residency/apartments': EVERYONE,
  '/residency/residents': RESIDENCY,
  '/residency/events': RESIDENCY,
  '/residency/roster': RESIDENCY,
  '/billing/fee-rates': BILLING,
  '/billing/campaigns': BILLING,
  '/billing/invoices': BILLING,
  '/v2/vehicles': VEHICLES,
  '/v2/utilities': BILLING,
  '/collections/counter': COLLECTIONS,
  '/collections/receipts': COLLECTIONS,
  '/reports': BILLING,
} satisfies Record<string, RoleCode[]>;

export type PagePath = keyof typeof PAGE_ROLES;

export function canOpen(role: RoleCode, page: PagePath): boolean {
  return PAGE_ROLES[page].includes(role);
}

/** Sửa hồ sơ căn hộ, xem và sửa sổ hộ, nhân khẩu (A09–A26). */
export const canManageResidency = (role: RoleCode) => RESIDENCY.includes(role);
/** Xem báo cáo thu và công nợ (C06–C08). */
export const canViewReports = (role: RoleCode) => BILLING.includes(role);
/** Xem đợt đóng góp (B03, B04) và thu tiền (C01–C05). */
export const canCollect = (role: RoleCode) => COLLECTIONS.includes(role);
