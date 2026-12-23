/** Kiểu dữ liệu của API căn hộ và dân cư (A07–A26). Tên và chữ hoa, chữ thường phải khớp backend. */
import type { ISODate, ISODateTime, Id, Page, PageQuery } from '@/lib/types';

export type ApartmentType = '1PN' | '2PN' | '3PN' | 'Penthouse';
export type ApartmentStatus = 'VACANT' | 'OCCUPIED';
export type Relationship = 'HEAD' | 'SPOUSE' | 'CHILD' | 'PARENT' | 'OTHER';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type ResidencyStatus = 'PERMANENT' | 'TEMPORARY' | 'ABSENT' | 'MOVED_OUT';
export type EntryStatus = 'PERMANENT' | 'TEMPORARY';
export type ResidencyEventType = 'TEMPORARY' | 'ABSENT' | 'MOVE';
export type RosterFormat = 'json' | 'xlsx';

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
