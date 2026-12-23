/** Kiểu dữ liệu của API báo cáo (C06–C08). Tên và chữ hoa, chữ thường phải khớp backend. */
import type { ApartmentType } from '@/features/residency/types';
import type { ISODate, ISODateTime, Id, Page, PageQuery, YearMonth } from '@/lib/types';

export type BalanceStatus = 'NOT_BILLED' | 'UNPAID' | 'PARTIAL' | 'PAID';
export type ReportFormat = 'json' | 'xlsx' | 'pdf';
export type GroupBy = 'month' | 'quarter';
export type Audience = 'internal' | 'bulletin';

// C06 Báo cáo đối chiếu thu phí
export interface CollectionReportQuery {
  fromPeriod: YearMonth;
  toPeriod: YearMonth;
  groupBy?: GroupBy;
  asOf?: ISODate;
  floor?: number;
  apartmentType?: ApartmentType;
  format?: ReportFormat;
}

export interface CollectionBucket {
  bucket: string;
  billed: number;
  allocatedToInvoices: number;
  outstanding: number;
  collectionPercent: number | null;
  cashFees: number;
  cashUtilities: number;
  cashDonations: number;
  cashTotal: number;
}

export interface CollectionReport {
  fromPeriod: YearMonth;
  toPeriod: YearMonth;
  groupBy: GroupBy;
  asOf: ISODate;
  rows: CollectionBucket[];
}

// C07 Báo cáo công nợ theo căn hộ
export interface BalanceReportQuery extends PageQuery {
  period: YearMonth;
  asOf?: ISODate;
  floor?: number;
  apartmentType?: ApartmentType;
  status?: BalanceStatus;
  format?: ReportFormat;
}

export interface BalanceRow {
  apartmentId: Id;
  apartmentCode: string;
  floor: number;
  apartmentType: ApartmentType;
  billed: number;
  paidAmount: number;
  outstanding: number;
  status: BalanceStatus;
}

export interface BalanceResult {
  period: YearMonth;
  asOf: ISODate;
  rows: Page<BalanceRow>;
  totalBilled: number;
  totalPaid: number;
  totalOutstanding: number;
}

// C08 Báo cáo tổng hợp đóng góp
export interface DonationReportQuery {
  campaignId: Id;
  audience?: Audience;
  format?: ReportFormat;
}

export interface DonorRow {
  apartmentCode: string;
  payerName: string;
  paymentDate: ISODateTime;
  amount: number;
}

export interface DonorApartment {
  apartmentCode: string;
  totalAmount: number;
}

export interface DonationReport {
  campaignId: Id;
  campaignName: string;
  audience: Audience;
  entries: DonorRow[];
  byApartment: DonorApartment[];
  totalAmount: number;
}
