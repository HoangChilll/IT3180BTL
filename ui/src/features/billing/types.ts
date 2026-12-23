/** Kiểu dữ liệu của API phí, đóng góp, hóa đơn, xe và thu hộ (B01–B10, V2-B01–V2-B08). Tên và chữ hoa, chữ thường phải khớp backend. */
import type { ISODate, ISODateTime, Id, PageQuery, YearMonth } from '@/lib/types';

export type RateCategory = 'SERVICE' | 'MANAGEMENT' | 'MOTORBIKE' | 'CAR';
export type FeeType = 'SERVICE' | 'MANAGEMENT' | 'PARKING';
export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type CampaignStatus = 'ACTIVE' | 'CLOSED';
export type CloseCampaign = 'CLOSED';
export type VehicleType = 'MOTORBIKE' | 'CAR';
export type VehicleStatus = 'ACTIVE' | 'INACTIVE';
export type UtilityType = 'ELECTRICITY' | 'WATER' | 'INTERNET';

// B01–B02 Đơn giá
export interface RateListQuery extends PageQuery {
  category?: RateCategory;
  asOf?: ISODate;
}

export interface RateRow {
  id: Id;
  category: RateCategory;
  unitPrice: number;
  effectiveDate: ISODate;
  decisionNo: string;
  note: string | null;
  updatedBy: Id;
  updatedAt: ISODateTime;
}

export interface CreateRate {
  category: RateCategory;
  unitPrice: number;
  effectiveDate: ISODate;
  decisionNo: string;
  note?: string;
}

// B03–B06 Đợt đóng góp
export interface CampaignListQuery extends PageQuery {
  status?: CampaignStatus;
  activeOn?: ISODate;
}

export interface Campaign {
  id: Id;
  name: string;
  purpose: string;
  organizer: string;
  startDate: ISODate;
  endDate: ISODate;
  status: CampaignStatus;
  createdBy: Id;
  createdAt: ISODateTime;
}

export interface CreateCampaign {
  name: string;
  purpose: string;
  organizer: string;
  startDate: ISODate;
  endDate: ISODate;
}

export interface UpdateCampaign {
  name?: string;
  purpose?: string;
  organizer?: string;
  startDate?: ISODate;
  endDate?: ISODate;
  status?: CloseCampaign;
}

// B07–B10 Hóa đơn & Bảng kê
export interface GenerateInvoices {
  period: YearMonth;
}

export interface GenerationResult {
  period: YearMonth;
  createdCount: number;
  skippedCount: number;
}

export interface InvoiceListQuery extends PageQuery {
  apartmentId?: Id;
  period?: YearMonth;
  feeType?: FeeType;
  status?: PaymentStatus;
}

export interface InvoiceRow {
  id: Id;
  apartmentId: Id;
  apartmentCode: string;
  period: YearMonth;
  feeType: FeeType;
  title: string;
  amount: number;
  paidAmount: number;
  outstanding: number;
  status: PaymentStatus;
}

export interface InvoiceLine {
  id: Id;
  rateId: Id;
  description: string;
  quantity: number;
  unitLabel: string;
  unitPrice: number;
  amount: number;
}

export interface InvoiceDetail extends InvoiceRow {
  areaSnapshot: number;
  generatedBy: Id;
  generatedAt: ISODateTime;
  lines: InvoiceLine[];
}

export interface StatementQuery {
  apartmentId: Id;
  period: YearMonth;
}

export interface Statement {
  apartmentId: Id;
  apartmentCode: string;
  period: YearMonth;
  invoices: InvoiceRow[];
  totalAmount: number;
  totalPaid: number;
  totalOutstanding: number;
}

// V2-B01–V2-B04 Quản lý Xe
export interface VehicleListQuery extends PageQuery {
  apartmentId?: Id;
  licensePlate?: string;
  vehicleType?: VehicleType;
  status?: VehicleStatus;
}

export interface VehicleDetail {
  id: Id;
  apartmentId: Id;
  vehicleType: VehicleType;
  licensePlate: string;
  ownerName: string;
  registeredDate: ISODate;
  brandModel: string | null;
  endDate: ISODate | null;
  status: VehicleStatus;
}

export interface CreateVehicle {
  apartmentId: Id;
  vehicleType: VehicleType;
  licensePlate: string;
  ownerName: string;
  registeredDate: ISODate;
  brandModel?: string;
}

export interface UpdateVehicle {
  ownerName?: string;
  brandModel?: string | null;
  status?: VehicleStatus;
  endDate?: ISODate;
}

// V2-B05–V2-B08 Hóa đơn thu hộ Điện/Nước/Internet
export interface UtilityListQuery extends PageQuery {
  apartmentId?: Id;
  period?: YearMonth;
  utilityType?: UtilityType;
  provider?: string;
  status?: PaymentStatus;
}

export interface UtilityDetail {
  id: Id;
  apartmentId: Id;
  period: YearMonth;
  utilityType: UtilityType;
  provider: string;
  amount: number;
  paidAmount: number;
  outstanding: number;
  status: PaymentStatus;
  note: string | null;
  createdAt: ISODateTime;
}

export interface CreateUtility {
  apartmentId: Id;
  period: YearMonth;
  utilityType: UtilityType;
  provider: string;
  amount: number;
  note?: string;
}

export interface UpdateUtility {
  provider?: string;
  amount?: number;
  note?: string | null;
}
