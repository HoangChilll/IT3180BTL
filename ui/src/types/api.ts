// ============================================================================
// BlueMoon · Đặc tả TypeScript cho 52 API (/api/v1)
// Đúng chính xác từng chữ hoa/thường theo BlueMoon-API-rut-gon.md
// ============================================================================

// Kiểu nguyên thủy quy ước
export type Id = number;
/** Dạng YYYY-MM-DD, ví dụ: "2026-12-08" */
export type ISODate = string;
/** Dạng YYYY-MM, ví dụ: "2026-12" */
export type YearMonth = string;
/** Dạng YYYY-MM-DDTHH:mm:ss+07:00, ví dụ: "2026-12-08T10:30:00+07:00" */
export type ISODateTime = string;

// ============================================================================
// Bảng giá trị Enum (đúng chính xác chữ hoa/thường)
// ============================================================================

export type RoleCode = 'ADMIN' | 'ACCOUNTANT' | 'CASHIER' | 'RESIDENT_OFFICER';
export type AccountStatus = 'ACTIVE' | 'LOCKED';
export type ApartmentType = '1PN' | '2PN' | '3PN' | 'Penthouse';
export type ApartmentStatus = 'VACANT' | 'OCCUPIED';
export type Relationship = 'HEAD' | 'SPOUSE' | 'CHILD' | 'PARENT' | 'OTHER';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type ResidencyStatus = 'PERMANENT' | 'TEMPORARY' | 'ABSENT' | 'MOVED_OUT';
export type EntryStatus = 'PERMANENT' | 'TEMPORARY';
export type ResidencyEventType = 'TEMPORARY' | 'ABSENT' | 'MOVE';
export type RateCategory = 'SERVICE' | 'MANAGEMENT' | 'MOTORBIKE' | 'CAR';
export type FeeType = 'SERVICE' | 'MANAGEMENT' | 'PARKING';
export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type BalanceStatus = 'NOT_BILLED' | 'UNPAID' | 'PARTIAL' | 'PAID';
export type CampaignStatus = 'ACTIVE' | 'CLOSED';
export type CloseCampaign = 'CLOSED';
export type VehicleType = 'MOTORBIKE' | 'CAR';
export type VehicleStatus = 'ACTIVE' | 'INACTIVE';
export type UtilityType = 'ELECTRICITY' | 'WATER' | 'INTERNET';
export type SourceKind = 'INVOICE' | 'UTILITY' | 'DONATION';
export type DebtKind = 'INVOICE' | 'UTILITY';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER';
export type ReportFormat = 'json' | 'xlsx' | 'pdf';
export type RosterFormat = 'json' | 'xlsx';
export type PdfFormat = 'pdf';
export type GroupBy = 'month' | 'quarter';
export type Audience = 'internal' | 'bulletin';

// ============================================================================
// Kiểu phân trang và lỗi dùng chung
// ============================================================================

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
}

export interface ApiError {
  code: string;
  message: string;
}

// ============================================================================
// NHÁNH 1 · Cán bộ, Căn hộ và Dân cư (A01–A26)
// ============================================================================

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

// A07
export interface ApartmentListQuery extends PageQuery {
  code?: string;
  floor?: number;
  apartmentType?: ApartmentType;
  status?: ApartmentStatus;
}

export interface ApartmentRow {
  id: Id;
  code: string;
  floor: number;
  area: number;
  apartmentType: ApartmentType;
  status: ApartmentStatus;
  representativeName: string | null;
  residentCount: number;
}

// A08
export interface ApartmentDetail extends ApartmentRow {
  notes: string | null;
  createdAt: ISODateTime;
}

// A09
export interface CreateApartment {
  code: string;
  floor: number;
  area: number;
  apartmentType: ApartmentType;
  status?: ApartmentStatus;
  notes?: string;
}

// A10
export interface UpdateApartment {
  code?: string;
  floor?: number;
  area?: number;
  apartmentType?: ApartmentType;
  status?: ApartmentStatus;
  notes?: string | null;
}

// A11–A17 Sổ hộ khẩu & Người đại diện
export interface BookRow {
  id: Id;
  bookNo: string;
  apartmentId: Id;
  issuedOn: ISODate;
  closedOn: ISODate | null;
  sourceBookId: Id | null;
}

export interface Representative {
  id: Id;
  apartmentId: Id;
  residentName: string;
  cccd: string;
  phone: string;
  effectiveDate: ISODate;
  endDate: ISODate | null;
  note: string | null;
  updatedBy: Id;
}

export interface RepresentativeInput {
  residentName: string;
  cccd: string;
  phone: string;
  note?: string;
}

export interface MemberRow {
  membershipId: Id;
  residentId: Id;
  fullName: string;
  relationship: Relationship;
  fromDate: ISODate;
  toDate: ISODate | null;
}

export interface MemberRelation {
  residentId: Id;
  relationship: Relationship;
}

// A12
export interface BookDetail extends BookRow {
  asOf: ISODate;
  representative: Representative | null;
  members: MemberRow[];
}

// A13
export interface OpenBook {
  bookNo: string;
  issuedOn: ISODate;
  representative: RepresentativeInput;
}

// A14
export interface UpdateBook {
  bookNo?: string;
  issuedOn?: ISODate;
  closedOn?: ISODate;
}

// A15
export interface RepresentativeListQuery extends PageQuery {
  asOf?: ISODate;
}

// A16
export interface ChangeRepresentative {
  effectiveDate: ISODate;
  residentName: string;
  cccd: string;
  phone: string;
  note?: string;
  memberRelationships?: MemberRelation[];
}

// A17
export interface SplitBook {
  targetApartmentId: Id;
  bookNo: string;
  effectiveDate: ISODate;
  representative: RepresentativeInput;
  members: MemberRelation[];
  replacementRepresentative?: RepresentativeInput;
}

export interface SplitResult {
  sourceBookId: Id;
  newBookId: Id;
  targetApartmentId: Id;
  effectiveDate: ISODate;
  movedResidentIds: Id[];
}

// A18–A21 Hồ sơ cư dân
export interface ResidentListQuery extends PageQuery {
  q?: string;
  apartmentId?: Id;
  householdBookId?: Id;
  residencyStatus?: ResidencyStatus;
}

export interface ResidentRow {
  id: Id;
  apartmentId: Id;
  fullName: string;
  cccd: string;
  dob: ISODate;
  gender: Gender;
  relationship: Relationship;
  residencyStatus: ResidencyStatus;
}

export interface ResidentDetail extends ResidentRow {
  householdBookId: Id | null;
  phone: string | null;
  occupation: string | null;
  createdAt: ISODateTime;
}

export interface NewResidentInput {
  fullName: string;
  cccd: string;
  dob: ISODate;
  gender: Gender;
  phone?: string;
  occupation?: string;
}

// A20
export type AddMember =
  | {
      fromDate: ISODate;
      relationship: Relationship;
      residencyStatus: EntryStatus;
      residentId: Id;
      newResident?: never;
    }
  | {
      fromDate: ISODate;
      relationship: Relationship;
      residencyStatus: EntryStatus;
      residentId?: never;
      newResident: NewResidentInput;
    };

export interface MembershipResult {
  householdBookId: Id;
  member: MemberRow;
  resident: ResidentDetail;
}

// A21
export interface UpdateResident {
  fullName?: string;
  cccd?: string;
  dob?: ISODate;
  gender?: Gender;
  phone?: string | null;
  occupation?: string | null;
}

// A22–A26 Biến động và báo cáo cư trú
export interface RecordEvent {
  eventType: ResidencyEventType;
  fromDate: ISODate;
  reason: string;
  toDate?: ISODate;
  destinationApartmentId?: Id;
  destinationRelationship?: Relationship;
  replacementRepresentative?: RepresentativeInput;
}

export interface EventRow {
  id: Id;
  residentId: Id;
  apartmentId: Id;
  destinationApartmentId: Id | null;
  eventType: ResidencyEventType;
  fromDate: ISODate;
  toDate: ISODate | null;
  reason: string;
  recordedBy: Id;
  createdAt: ISODateTime;
}

// A23
export interface ResidencyEventQuery extends PageQuery {
  residentId?: Id;
  apartmentId?: Id;
  eventType?: ResidencyEventType;
  fromDate?: ISODate;
  toDate?: ISODate;
}

// A24
export interface EndEvent {
  toDate: ISODate;
}

// A26
export interface RosterQuery extends PageQuery {
  apartmentId?: Id;
  residencyStatus?: ResidencyStatus;
  asOf?: ISODate;
  format?: RosterFormat;
}

export interface RosterRow {
  residentId: Id;
  fullName: string;
  cccd: string;
  apartmentId: Id;
  apartmentCode: string;
  householdBookId: Id | null;
  relationship: Relationship;
  residencyStatus: ResidencyStatus;
  events: EventRow[];
}

export interface RosterResult {
  asOf: ISODate;
  rows: Page<RosterRow>;
}

// ============================================================================
// NHÁNH 2 · Đơn giá, Đợt đóng góp, Hóa đơn & Giai đoạn 2 (B01–B10, V2-B01–V2-B08)
// ============================================================================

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

// ============================================================================
// NHÁNH 3 · Công nợ, Phiếu thu và Báo cáo (C01–C08)
// ============================================================================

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
