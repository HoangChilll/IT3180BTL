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
import type { BalanceStatus } from '@/features/report/types';
import type {
  ApartmentStatus,
  ApartmentType,
  Gender,
  Relationship,
  ResidencyEventType,
  ResidencyStatus,
} from '@/features/residency/types';
import type { AccountStatus, RoleCode } from '@/features/staff/types';

/** Đã xong, xong một phần, cần xử lý, không còn hiệu lực; `plain` là phân loại, không phải trạng thái. */
export type BadgeTone = 'ok' | 'part' | 'bad' | 'off' | 'plain';

export interface EnumMeta {
  label: string;
  tone: BadgeTone;
}

export const ROLE_LABELS: Record<RoleCode, EnumMeta> = {
  ADMIN: { label: 'Trưởng Ban quản trị', tone: 'plain' },
  ACCOUNTANT: { label: 'Kế toán', tone: 'plain' },
  CASHIER: { label: 'Thủ quỹ', tone: 'plain' },
  RESIDENT_OFFICER: { label: 'Cán bộ dân cư', tone: 'plain' },
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, EnumMeta> = {
  ACTIVE: { label: 'Đang hoạt động', tone: 'ok' },
  LOCKED: { label: 'Đã khóa', tone: 'bad' },
};

export const APARTMENT_STATUS_LABELS: Record<ApartmentStatus, EnumMeta> = {
  OCCUPIED: { label: 'Đang ở', tone: 'ok' },
  VACANT: { label: 'Đang trống', tone: 'off' },
};

export const APARTMENT_TYPE_LABELS: Record<ApartmentType, string> = {
  '1PN': '1 phòng ngủ',
  '2PN': '2 phòng ngủ',
  '3PN': '3 phòng ngủ',
  Penthouse: 'Penthouse',
};

export const RELATIONSHIP_LABELS: Record<Relationship, string> = {
  HEAD: 'Chủ hộ',
  SPOUSE: 'Vợ/chồng',
  CHILD: 'Con',
  PARENT: 'Cha/mẹ',
  OTHER: 'Khác',
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

export const RESIDENCY_STATUS_LABELS: Record<ResidencyStatus, EnumMeta> = {
  PERMANENT: { label: 'Thường trú', tone: 'ok' },
  TEMPORARY: { label: 'Tạm trú', tone: 'part' },
  ABSENT: { label: 'Tạm vắng', tone: 'part' },
  MOVED_OUT: { label: 'Đã chuyển đi', tone: 'off' },
};

export const RESIDENCY_EVENT_LABELS: Record<ResidencyEventType, EnumMeta> = {
  TEMPORARY: { label: 'Tạm trú', tone: 'plain' },
  ABSENT: { label: 'Tạm vắng', tone: 'plain' },
  MOVE: { label: 'Chuyển đi, chuyển căn', tone: 'plain' },
};

export const RATE_CATEGORY_LABELS: Record<RateCategory, { label: string; unit: string }> = {
  SERVICE: { label: 'Phí dịch vụ chung cư', unit: 'đ/m²/tháng' },
  MANAGEMENT: { label: 'Phí quản lý vận hành', unit: 'đ/m²/tháng' },
  MOTORBIKE: { label: 'Phí gửi xe máy', unit: 'đ/xe/tháng' },
  CAR: { label: 'Phí gửi ô tô', unit: 'đ/xe/tháng' },
};

export const FEE_TYPE_LABELS: Record<FeeType, EnumMeta> = {
  SERVICE: { label: 'Phí dịch vụ', tone: 'plain' },
  MANAGEMENT: { label: 'Phí quản lý', tone: 'plain' },
  PARKING: { label: 'Phí gửi xe', tone: 'plain' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, EnumMeta> = {
  PAID: { label: 'Đã thanh toán', tone: 'ok' },
  PARTIAL: { label: 'Thanh toán một phần', tone: 'part' },
  UNPAID: { label: 'Chưa thanh toán', tone: 'bad' },
};

export const BALANCE_STATUS_LABELS: Record<BalanceStatus, EnumMeta> = {
  PAID: { label: 'Đã đủ', tone: 'ok' },
  PARTIAL: { label: 'Còn thiếu', tone: 'part' },
  UNPAID: { label: 'Chưa nộp', tone: 'bad' },
  NOT_BILLED: { label: 'Chưa lập hóa đơn', tone: 'off' },
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, EnumMeta> = {
  ACTIVE: { label: 'Đang mở', tone: 'ok' },
  CLOSED: { label: 'Đã đóng', tone: 'off' },
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, EnumMeta> = {
  ACTIVE: { label: 'Đang gửi', tone: 'ok' },
  INACTIVE: { label: 'Đã ngừng gửi', tone: 'off' },
};

export const UTILITY_TYPE_LABELS: Record<UtilityType, EnumMeta> = {
  ELECTRICITY: { label: 'Tiền điện', tone: 'plain' },
  WATER: { label: 'Tiền nước', tone: 'plain' },
  INTERNET: { label: 'Internet', tone: 'plain' },
};

export const SOURCE_KIND_LABELS: Record<SourceKind, EnumMeta> = {
  INVOICE: { label: 'Phí chung cư', tone: 'plain' },
  UTILITY: { label: 'Thu hộ tiện ích', tone: 'plain' },
  DONATION: { label: 'Đóng góp tự nguyện', tone: 'plain' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
};
