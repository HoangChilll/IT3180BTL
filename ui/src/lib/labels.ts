import type {
  CampaignStatus,
  FeeType,
  PaymentStatus,
  RateCategory,
  UtilityType,
  VehicleStatus,
  VehicleType,
} from '@/features/billing/types';
import type { PaymentMethod, SourceKind } from '@/features/collection/types';
import type { Audience, BalanceStatus } from '@/features/report/types';
import type {
  ApartmentStatus,
  ApartmentType,
  Gender,
  Relationship,
  ResidencyEventType,
  ResidencyStatus,
} from '@/features/residency/types';
import type { AccountStatus, RoleCode } from '@/features/staff/types';

export type BadgeTone = 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate' | 'sky' | 'violet';

export interface EnumMeta {
  label: string;
  tone: BadgeTone;
}

export const ROLE_LABELS: Record<RoleCode, EnumMeta> = {
  ADMIN: { label: 'Trưởng Ban quản trị', tone: 'indigo' },
  ACCOUNTANT: { label: 'Kế toán', tone: 'emerald' },
  CASHIER: { label: 'Thủ quỹ', tone: 'violet' },
  RESIDENT_OFFICER: { label: 'Cán bộ dân cư', tone: 'sky' },
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, EnumMeta> = {
  ACTIVE: { label: 'Đang hoạt động', tone: 'emerald' },
  LOCKED: { label: 'Đã khóa', tone: 'rose' },
};

export const APARTMENT_STATUS_LABELS: Record<ApartmentStatus, EnumMeta> = {
  OCCUPIED: { label: 'Đang ở', tone: 'emerald' },
  VACANT: { label: 'Đang trống', tone: 'slate' },
};

export const APARTMENT_TYPE_LABELS: Record<ApartmentType, string> = {
  '1PN': '1 Phòng ngủ',
  '2PN': '2 Phòng ngủ',
  '3PN': '3 Phòng ngủ',
  Penthouse: 'Penthouse',
};

export const RELATIONSHIP_LABELS: Record<Relationship, string> = {
  HEAD: 'Chủ hộ',
  SPOUSE: 'Vợ / Chồng',
  CHILD: 'Con',
  PARENT: 'Cha / Mẹ',
  OTHER: 'Khác',
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

export const RESIDENCY_STATUS_LABELS: Record<ResidencyStatus, EnumMeta> = {
  PERMANENT: { label: 'Thường trú', tone: 'emerald' },
  TEMPORARY: { label: 'Tạm trú', tone: 'sky' },
  ABSENT: { label: 'Tạm vắng', tone: 'amber' },
  MOVED_OUT: { label: 'Đã chuyển đi', tone: 'slate' },
};

export const RESIDENCY_EVENT_LABELS: Record<ResidencyEventType, EnumMeta> = {
  TEMPORARY: { label: 'Khai báo tạm trú', tone: 'sky' },
  ABSENT: { label: 'Khai báo tạm vắng', tone: 'amber' },
  MOVE: { label: 'Chuyển đi / Chuyển căn', tone: 'violet' },
};

export const RATE_CATEGORY_LABELS: Record<RateCategory, { label: string; unit: string }> = {
  SERVICE: { label: 'Phí dịch vụ chung cư', unit: 'đ/m²/tháng' },
  MANAGEMENT: { label: 'Phí quản lý vận hành', unit: 'đ/m²/tháng' },
  MOTORBIKE: { label: 'Phí gửi xe máy', unit: 'đ/xe/tháng' },
  CAR: { label: 'Phí gửi ô tô', unit: 'đ/xe/tháng' },
};

export const FEE_TYPE_LABELS: Record<FeeType, EnumMeta> = {
  SERVICE: { label: 'Phí dịch vụ', tone: 'indigo' },
  MANAGEMENT: { label: 'Phí quản lý', tone: 'sky' },
  PARKING: { label: 'Phí gửi xe', tone: 'violet' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, EnumMeta> = {
  PAID: { label: 'Đã thanh toán', tone: 'emerald' },
  PARTIAL: { label: 'Thanh toán một phần', tone: 'amber' },
  UNPAID: { label: 'Chưa thanh toán', tone: 'rose' },
};

export const BALANCE_STATUS_LABELS: Record<BalanceStatus, EnumMeta> = {
  PAID: { label: 'Đã đủ', tone: 'emerald' },
  PARTIAL: { label: 'Còn thiếu', tone: 'amber' },
  UNPAID: { label: 'Chưa nộp', tone: 'rose' },
  NOT_BILLED: { label: 'Chưa lập hóa đơn', tone: 'slate' },
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, EnumMeta> = {
  ACTIVE: { label: 'Đang mở', tone: 'emerald' },
  CLOSED: { label: 'Đã đóng', tone: 'slate' },
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, EnumMeta> = {
  ACTIVE: { label: 'Đang gửi', tone: 'emerald' },
  INACTIVE: { label: 'Đã ngừng gửi', tone: 'slate' },
};

export const UTILITY_TYPE_LABELS: Record<UtilityType, EnumMeta> = {
  ELECTRICITY: { label: 'Tiền điện', tone: 'amber' },
  WATER: { label: 'Tiền nước', tone: 'sky' },
  INTERNET: { label: 'Internet', tone: 'indigo' },
};

export const SOURCE_KIND_LABELS: Record<SourceKind, EnumMeta> = {
  INVOICE: { label: 'Phí chung cư', tone: 'indigo' },
  UTILITY: { label: 'Thu hộ tiện ích', tone: 'sky' },
  DONATION: { label: 'Đóng góp tự nguyện', tone: 'emerald' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
};

export const AUDIENCE_LABELS: Record<Audience, string> = {
  internal: 'Nội bộ (đầy đủ)',
  bulletin: 'Bảng tin công khai',
};
