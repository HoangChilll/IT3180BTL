/** Kiểu dữ liệu của API công nợ và phiếu thu (C01–C05). Tên và chữ hoa, chữ thường phải khớp backend. */
import type { PaymentStatus } from '@/features/billing/types';
import type { ISODate, ISODateTime, Id, PageQuery, YearMonth } from '@/lib/types';

export type SourceKind = 'INVOICE' | 'UTILITY' | 'DONATION';
export type DebtKind = 'INVOICE' | 'UTILITY';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER';

// C01
export interface DebtQuery {
  apartmentCode: string;
  throughPeriod: YearMonth;
}

export interface DebtLine {
  sourceKind: DebtKind;
  sourceId: Id;
  period: YearMonth;
  label: string;
  amount: number;
  paidAmount: number;
  outstanding: number;
  status: PaymentStatus;
}

export interface DebtSummary {
  apartmentId: Id;
  apartmentCode: string;
  representativeName: string | null;
  area: number;
  throughPeriod: YearMonth;
  items: DebtLine[];
  totalOutstanding: number;
}

// C02–C05 Phiếu thu
export interface PaymentLineInput {
  sourceKind: SourceKind;
  sourceId: Id;
  amount: number;
}

export interface CreateReceipt {
  apartmentId: Id;
  payerName: string;
  paymentMethod: PaymentMethod;
  items: PaymentLineInput[];
  allowPublicDisclosure?: boolean;
  note?: string;
}

export interface ReceiptLine {
  id: Id;
  sourceKind: SourceKind;
  sourceId: Id;
  description: string;
  period: YearMonth | null;
  provider: string | null;
  amount: number;
}

export interface ReceiptRow {
  id: Id;
  receiptNo: string;
  apartmentId: Id;
  apartmentCode: string;
  payerName: string;
  paymentMethod: PaymentMethod;
  paymentDate: ISODateTime;
  cashierId: Id;
  cashierName: string;
  totalAmount: number;
}

export interface ReceiptDetail extends ReceiptRow {
  note: string | null;
  allowPublicDisclosure: boolean;
  items: ReceiptLine[];
}

export interface ReceiptListQuery extends PageQuery {
  apartmentId?: Id;
  receiptNo?: string;
  cashierId?: Id;
  fromDate?: ISODate;
  toDate?: ISODate;
}
