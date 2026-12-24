import { AppApiError } from '@/lib/axios';
import { RELATIONSHIP_LABELS, RESIDENCY_STATUS_LABELS } from '@/lib/labels';
import { formatDate, nowISODateTime, todayISO } from '@/lib/format';
import { createMockExcelBlob, createMockPdfBlob } from '@/mock/files';
import { mockDb, paginate } from '@/mock/db';
import type {
  AddMember,
  ApartmentDetail,
  ApartmentListQuery,
  ApartmentRow,
  BookDetail,
  BookRow,
  ChangeRepresentative,
  CreateApartment,
  EndEvent,
  EventRow,
  MembershipResult,
  OpenBook,
  RecordEvent,
  Representative,
  RepresentativeListQuery,
  ResidencyEventQuery,
  ResidentDetail,
  ResidentListQuery,
  ResidentRow,
  RosterQuery,
  RosterResult,
  RosterRow,
  SplitBook,
  SplitResult,
  UpdateApartment,
  UpdateBook,
  UpdateResident,
} from '@/features/residency/types';
import type { ISODate, Id, Page, PageQuery } from '@/lib/types';
import type { residencyLive } from './api.live';

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

function buildBookDetail(bookId: Id, asOf: ISODate = todayISO()): BookDetail {
  const book = mockDb.householdBooks.find((b) => b.id === bookId);
  if (!book) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ hộ khẩu.');
  const rep =
    mockDb.representatives.find(
      (r) =>
        r.apartmentId === book.apartmentId &&
        r.effectiveDate <= asOf &&
        (!r.endDate || r.endDate >= asOf),
    ) || null;
  const members = mockDb.memberships
    .filter(
      (m) => m.bookId === bookId && m.fromDate <= asOf && (!m.toDate || m.toDate >= asOf),
    )
    .map(({ bookId: _b, ...rest }) => rest);

  return { ...book, asOf, representative: rep, members };
}

/** Căn hộ, sổ hộ, cư dân và biến động cư trú (A07–A26): dữ liệu mẫu trong trình duyệt, không cần backend. */
export const residencyMock: typeof residencyLive = {
  // ==========================================================================
  // Căn hộ (A07–A10)
  // ==========================================================================

  // A07 · GET /apartments
  async getApartments(query: ApartmentListQuery = {}): Promise<Page<ApartmentRow>> {
    await delay();
    let list = [...mockDb.apartments];
    if (query.code) {
      const c = query.code.toLowerCase();
      list = list.filter((a) => a.code.toLowerCase().includes(c));
    }
    if (query.floor) list = list.filter((a) => a.floor === Number(query.floor));
    if (query.apartmentType) list = list.filter((a) => a.apartmentType === query.apartmentType);
    if (query.status) list = list.filter((a) => a.status === query.status);
    return paginate(list, query.page, query.size);
  },

  // A08 · GET /apartments/{id}
  async getApartmentDetail(id: Id): Promise<ApartmentDetail> {
    await delay();
    const apt = mockDb.apartments.find((a) => a.id === id);
    if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
    return { ...apt };
  },

  // A09 · POST /apartments
  async createApartment(payload: CreateApartment): Promise<ApartmentDetail> {
    await delay();
    if (mockDb.apartments.some((a) => a.code.toLowerCase() === payload.code.toLowerCase())) {
      throw new AppApiError(409, 'APARTMENT_CODE_EXISTS', `Mã căn hộ ${payload.code} đã tồn tại.`);
    }
    const created: ApartmentDetail = {
      id: ++mockDb.nextId,
      code: payload.code.toUpperCase(),
      floor: payload.floor,
      area: payload.area,
      apartmentType: payload.apartmentType,
      status: payload.status || 'VACANT',
      representativeName: null,
      residentCount: 0,
      notes: payload.notes || null,
      createdAt: nowISODateTime(),
    };
    mockDb.apartments.unshift(created);
    return created;
  },

  // A10 · PATCH /apartments/{id}
  async updateApartment(id: Id, payload: UpdateApartment): Promise<ApartmentDetail> {
    await delay();
    const apt = mockDb.apartments.find((a) => a.id === id);
    if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
    Object.assign(apt, payload);
    return { ...apt };
  },

  // ==========================================================================
  // Sổ hộ khẩu & Người đại diện (A11–A17)
  // ==========================================================================

  // A11 · GET /apartments/{id}/household-books
  async getHouseholdBooks(apartmentId: Id, query: PageQuery = {}): Promise<Page<BookRow>> {
    await delay();
    const list = mockDb.householdBooks.filter((b) => b.apartmentId === apartmentId);
    return paginate(list, query.page, query.size);
  },

  // A12 · GET /household-books/{id}
  async getHouseholdBookDetail(bookId: Id, asOf?: ISODate): Promise<BookDetail> {
    await delay();
    return buildBookDetail(bookId, asOf || todayISO());
  },

  // A13 · POST /apartments/{id}/household-books
  async openHouseholdBook(apartmentId: Id, payload: OpenBook): Promise<BookDetail> {
    await delay();
    const apt = mockDb.apartments.find((a) => a.id === apartmentId);
    if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
    if (mockDb.householdBooks.some((b) => b.apartmentId === apartmentId && !b.closedOn)) {
      throw new AppApiError(
        409,
        'ACTIVE_BOOK_EXISTS',
        'Căn hộ đang có sổ hộ khẩu mở. Cần đóng sổ cũ trước khi cấp sổ mới.',
      );
    }
    const bookId = ++mockDb.nextId;
    const newBook: BookRow = {
      id: bookId,
      bookNo: payload.bookNo,
      apartmentId,
      issuedOn: payload.issuedOn,
      closedOn: null,
      sourceBookId: null,
    };
    mockDb.householdBooks.unshift(newBook);

    const newRep: Representative = {
      id: ++mockDb.nextId,
      apartmentId,
      residentName: payload.representative.residentName,
      cccd: payload.representative.cccd,
      phone: payload.representative.phone,
      effectiveDate: payload.issuedOn,
      endDate: null,
      note: payload.representative.note || null,
      updatedBy: 3,
    };
    mockDb.representatives.unshift(newRep);
    apt.representativeName = newRep.residentName;
    apt.status = 'OCCUPIED';
    return buildBookDetail(bookId, payload.issuedOn);
  },

  // A14 · PATCH /household-books/{id}
  async updateHouseholdBook(bookId: Id, payload: UpdateBook): Promise<BookDetail> {
    await delay();
    const book = mockDb.householdBooks.find((b) => b.id === bookId);
    if (!book) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ hộ khẩu.');
    if (payload.closedOn && payload.closedOn <= (payload.issuedOn ?? book.issuedOn)) {
      throw new AppApiError(
        400,
        'INVALID_CLOSED_DATE',
        'Ngày đóng sổ phải lớn hơn ngày cấp sổ.',
      );
    }
    Object.assign(book, payload);
    return buildBookDetail(bookId);
  },

  // A15 · GET /apartments/{id}/representatives
  async getRepresentatives(
    apartmentId: Id,
    query: RepresentativeListQuery = {},
  ): Promise<Page<Representative>> {
    await delay();
    let list = mockDb.representatives.filter((r) => r.apartmentId === apartmentId);
    if (query.asOf) {
      list = list.filter(
        (r) => r.effectiveDate <= query.asOf! && (!r.endDate || r.endDate >= query.asOf!),
      );
    }
    return paginate(list, query.page, query.size);
  },

  // A16 · POST /household-books/{id}/representative-changes
  async changeRepresentative(bookId: Id, payload: ChangeRepresentative): Promise<Representative> {
    await delay();
    const book = mockDb.householdBooks.find((b) => b.id === bookId);
    if (!book) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ hộ khẩu.');
    if (payload.effectiveDate > todayISO()) {
      throw new AppApiError(
        400,
        'FUTURE_DATE_NOT_SUPPORTED',
        'Ngày hiệu lực không được ở tương lai.',
      );
    }
    const currentRep = mockDb.representatives.find(
      (r) => r.apartmentId === book.apartmentId && !r.endDate,
    );
    if (currentRep && payload.effectiveDate <= currentRep.effectiveDate) {
      throw new AppApiError(
        400,
        'INVALID_EFFECTIVE_DATE',
        `Ngày hiệu lực mới phải lớn hơn ngày bắt đầu của đại diện hiện tại (${formatDate(currentRep.effectiveDate)}).`,
      );
    }
    mockDb.representatives
      .filter((r) => r.apartmentId === book.apartmentId && !r.endDate)
      .forEach((r) => {
        r.endDate = payload.effectiveDate;
      });

    const created: Representative = {
      id: ++mockDb.nextId,
      apartmentId: book.apartmentId,
      residentName: payload.residentName,
      cccd: payload.cccd,
      phone: payload.phone,
      effectiveDate: payload.effectiveDate,
      endDate: null,
      note: payload.note || null,
      updatedBy: 3,
    };
    mockDb.representatives.unshift(created);

    const apt = mockDb.apartments.find((a) => a.id === book.apartmentId);
    if (apt) apt.representativeName = created.residentName;

    if (payload.memberRelationships) {
      payload.memberRelationships.forEach((rel) => {
        const m = mockDb.memberships.find(
          (x) => x.bookId === bookId && x.residentId === rel.residentId && !x.toDate,
        );
        if (m) m.relationship = rel.relationship;
        const res = mockDb.residents.find((r) => r.id === rel.residentId);
        if (res) res.relationship = rel.relationship;
      });
    }
    return created;
  },

  // A17 · POST /household-books/{id}/splits
  async splitHouseholdBook(bookId: Id, payload: SplitBook): Promise<SplitResult> {
    await delay();
    const sourceBook = mockDb.householdBooks.find((b) => b.id === bookId);
    if (!sourceBook) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ nguồn.');
    const newBookId = ++mockDb.nextId;
    mockDb.householdBooks.unshift({
      id: newBookId,
      bookNo: payload.bookNo,
      apartmentId: payload.targetApartmentId,
      issuedOn: payload.effectiveDate,
      closedOn: null,
      sourceBookId: bookId,
    });

    mockDb.representatives.unshift({
      id: ++mockDb.nextId,
      apartmentId: payload.targetApartmentId,
      residentName: payload.representative.residentName,
      cccd: payload.representative.cccd,
      phone: payload.representative.phone,
      effectiveDate: payload.effectiveDate,
      endDate: null,
      note: payload.representative.note || null,
      updatedBy: 3,
    });

    const targetApt = mockDb.apartments.find((a) => a.id === payload.targetApartmentId);
    if (targetApt) {
      targetApt.representativeName = payload.representative.residentName;
      targetApt.status = 'OCCUPIED';
      targetApt.residentCount += payload.members.length;
    }

    const sourceApt = mockDb.apartments.find((a) => a.id === sourceBook.apartmentId);
    if (sourceApt) {
      sourceApt.residentCount = Math.max(0, sourceApt.residentCount - payload.members.length);
    }

    if (payload.replacementRepresentative) {
      mockDb.representatives
        .filter((r) => r.apartmentId === sourceBook.apartmentId && !r.endDate)
        .forEach((r) => (r.endDate = payload.effectiveDate));
      mockDb.representatives.unshift({
        id: ++mockDb.nextId,
        apartmentId: sourceBook.apartmentId,
        residentName: payload.replacementRepresentative.residentName,
        cccd: payload.replacementRepresentative.cccd,
        phone: payload.replacementRepresentative.phone,
        effectiveDate: payload.effectiveDate,
        endDate: null,
        note: payload.replacementRepresentative.note || null,
        updatedBy: 3,
      });
      if (sourceApt) sourceApt.representativeName = payload.replacementRepresentative.residentName;
    }

    const movedIds: Id[] = [];
    payload.members.forEach((m) => {
      movedIds.push(m.residentId);
      const oldMem = mockDb.memberships.find(
        (x) => x.bookId === bookId && x.residentId === m.residentId && !x.toDate,
      );
      if (oldMem) oldMem.toDate = payload.effectiveDate;
      const res = mockDb.residents.find((r) => r.id === m.residentId);
      if (res) {
        res.apartmentId = payload.targetApartmentId;
        res.householdBookId = newBookId;
        res.relationship = m.relationship;
        mockDb.memberships.push({
          membershipId: ++mockDb.nextId,
          bookId: newBookId,
          residentId: res.id,
          fullName: res.fullName,
          relationship: m.relationship,
          fromDate: payload.effectiveDate,
          toDate: null,
        });
      }
    });

    return {
      sourceBookId: bookId,
      newBookId,
      targetApartmentId: payload.targetApartmentId,
      effectiveDate: payload.effectiveDate,
      movedResidentIds: movedIds,
    };
  },

  // ==========================================================================
  // Hồ sơ cư dân (A18–A21)
  // ==========================================================================

  // A18 · GET /residents
  async getResidents(query: ResidentListQuery = {}): Promise<Page<ResidentRow>> {
    await delay();
    let list = [...mockDb.residents];
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter(
        (r) => r.fullName.toLowerCase().includes(q) || r.cccd.includes(q),
      );
    }
    if (query.apartmentId) list = list.filter((r) => r.apartmentId === Number(query.apartmentId));
    if (query.householdBookId)
      list = list.filter((r) => r.householdBookId === Number(query.householdBookId));
    if (query.residencyStatus)
      list = list.filter((r) => r.residencyStatus === query.residencyStatus);
    return paginate(list, query.page, query.size);
  },

  // A19 · GET /residents/{id}
  async getResidentDetail(id: Id): Promise<ResidentDetail> {
    await delay();
    const res = mockDb.residents.find((r) => r.id === id);
    if (!res) throw new AppApiError(404, 'RESIDENT_NOT_FOUND', 'Không tìm thấy hồ sơ cư dân.');
    return { ...res };
  },

  // A20 · POST /household-books/{id}/members
  async addMemberToBook(bookId: Id, payload: AddMember): Promise<MembershipResult> {
    await delay();
    const book = mockDb.householdBooks.find((b) => b.id === bookId);
    if (!book) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ hộ khẩu.');
    if (
      payload.relationship === 'HEAD' &&
      mockDb.memberships.some((m) => m.bookId === bookId && !m.toDate && m.relationship === 'HEAD')
    ) {
      throw new AppApiError(
        409,
        'ACTIVE_HEAD_EXISTS',
        'Mỗi sổ hộ khẩu chỉ có tối đa một chủ hộ.',
      );
    }
    let resident: ResidentDetail;
    if ('residentId' in payload && payload.residentId) {
      const found = mockDb.residents.find((r) => r.id === payload.residentId);
      if (!found) throw new AppApiError(404, 'RESIDENT_NOT_FOUND', 'Không tìm thấy cư dân.');
      found.apartmentId = book.apartmentId;
      found.householdBookId = bookId;
      found.relationship = payload.relationship;
      found.residencyStatus = payload.residencyStatus;
      resident = found;
    } else if ('newResident' in payload && payload.newResident) {
      resident = {
        id: ++mockDb.nextId,
        apartmentId: book.apartmentId,
        householdBookId: bookId,
        fullName: payload.newResident.fullName,
        cccd: payload.newResident.cccd,
        dob: payload.newResident.dob,
        gender: payload.newResident.gender,
        relationship: payload.relationship,
        residencyStatus: payload.residencyStatus,
        phone: payload.newResident.phone || null,
        occupation: payload.newResident.occupation || null,
        createdAt: nowISODateTime(),
      };
      mockDb.residents.unshift(resident);
    } else {
      throw new AppApiError(400, 'INVALID_PAYLOAD', 'Thiếu thông tin cư dân.');
    }

    const member = {
      membershipId: ++mockDb.nextId,
      residentId: resident.id,
      fullName: resident.fullName,
      relationship: payload.relationship,
      fromDate: payload.fromDate,
      toDate: null,
    };
    mockDb.memberships.push({ ...member, bookId });
    const apt = mockDb.apartments.find((a) => a.id === book.apartmentId);
    if (apt) apt.residentCount += 1;

    return { householdBookId: bookId, member, resident };
  },

  // A21 · PATCH /residents/{id}
  async updateResident(id: Id, payload: UpdateResident): Promise<ResidentDetail> {
    await delay();
    const res = mockDb.residents.find((r) => r.id === id);
    if (!res) throw new AppApiError(404, 'RESIDENT_NOT_FOUND', 'Không tìm thấy cư dân.');
    Object.assign(res, payload);
    return { ...res };
  },

  // ==========================================================================
  // Biến động & Báo cáo cư trú (A22–A26)
  // ==========================================================================

  // A22 · POST /residents/{id}/residency-events
  async recordResidencyEvent(residentId: Id, payload: RecordEvent): Promise<EventRow> {
    await delay();
    const res = mockDb.residents.find((r) => r.id === residentId);
    if (!res) throw new AppApiError(404, 'RESIDENT_NOT_FOUND', 'Không tìm thấy cư dân.');

    const ev: EventRow = {
      id: ++mockDb.nextId,
      residentId,
      apartmentId: res.apartmentId,
      destinationApartmentId: payload.destinationApartmentId || null,
      eventType: payload.eventType,
      fromDate: payload.fromDate,
      toDate: payload.toDate || null,
      reason: payload.reason,
      recordedBy: 3,
      createdAt: nowISODateTime(),
    };
    mockDb.residencyEvents.unshift(ev);

    if (payload.eventType === 'TEMPORARY') res.residencyStatus = 'TEMPORARY';
    if (payload.eventType === 'ABSENT') res.residencyStatus = 'ABSENT';
    if (payload.eventType === 'MOVE') {
      const membership = mockDb.memberships.find((m) => m.residentId === residentId && !m.toDate);
      if (membership) membership.toDate = payload.fromDate;
      const source = mockDb.apartments.find((a) => a.id === ev.apartmentId);
      if (source) {
        source.residentCount = Math.max(0, source.residentCount - 1);
        if (source.residentCount === 0) source.status = 'VACANT';
      }
      if (payload.destinationApartmentId) {
        res.apartmentId = payload.destinationApartmentId;
        if (payload.destinationRelationship) res.relationship = payload.destinationRelationship;
        const book = mockDb.householdBooks.find((b) => b.apartmentId === res.apartmentId && !b.closedOn);
        res.householdBookId = book?.id ?? null;
        if (book) {
          mockDb.memberships.push({
            membershipId: ++mockDb.nextId,
            bookId: book.id,
            residentId,
            fullName: res.fullName,
            relationship: res.relationship,
            fromDate: payload.fromDate,
            toDate: null,
          });
        }
        const target = mockDb.apartments.find((a) => a.id === res.apartmentId);
        if (target) {
          target.residentCount += 1;
          target.status = 'OCCUPIED';
        }
      } else {
        res.residencyStatus = 'MOVED_OUT';
        res.householdBookId = null;
      }
    }
    return ev;
  },

  // A23 · GET /residency-events
  async getResidencyEvents(query: ResidencyEventQuery = {}): Promise<Page<EventRow>> {
    await delay();
    let list = [...mockDb.residencyEvents];
    if (query.residentId) list = list.filter((e) => e.residentId === Number(query.residentId));
    if (query.apartmentId) list = list.filter((e) => e.apartmentId === Number(query.apartmentId));
    if (query.eventType) list = list.filter((e) => e.eventType === query.eventType);
    if (query.fromDate) list = list.filter((e) => e.fromDate >= query.fromDate!);
    if (query.toDate) list = list.filter((e) => e.fromDate <= query.toDate!);
    return paginate(list, query.page, query.size);
  },

  // A24 · PATCH /residency-events/{id}
  async endResidencyEvent(eventId: Id, payload: EndEvent): Promise<EventRow> {
    await delay();
    const ev = mockDb.residencyEvents.find((e) => e.id === eventId);
    if (!ev) throw new AppApiError(404, 'EVENT_NOT_FOUND', 'Không tìm thấy sự kiện cư trú.');
    if (payload.toDate < ev.fromDate) {
      throw new AppApiError(400, 'INVALID_DATE', 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
    }
    ev.toDate = payload.toDate;
    const res = mockDb.residents.find((r) => r.id === ev.residentId);
    if (res && (ev.eventType === 'ABSENT' || ev.eventType === 'TEMPORARY')) {
      res.residencyStatus = 'PERMANENT';
    }
    return { ...ev };
  },

  // A25 · GET /residency-events/{id}/declaration (PDF blob)
  async getDeclarationPdf(eventId: Id): Promise<Blob> {
    await delay();
    const ev = mockDb.residencyEvents.find((e) => e.id === eventId);
    const res = mockDb.residents.find((r) => r.id === ev?.residentId);
    const apt = mockDb.apartments.find((a) => a.id === ev?.apartmentId);
    return createMockPdfBlob('PHIEU KHAI BAO TAM TRU / TAM VANG', [
      `Ma su kien: #${eventId}`,
      `Loai khai bao: ${ev?.eventType || 'N/A'}`,
      `Ho va ten: ${res?.fullName || 'N/A'}`,
      `So CCCD: ${res?.cccd || 'N/A'}`,
      `Can ho: ${apt?.code || 'N/A'}`,
      `Tu ngay: ${formatDate(ev?.fromDate)}`,
      `Den ngay: ${ev?.toDate ? formatDate(ev.toDate) : 'Chua ket thuc'}`,
      `Ly do: ${ev?.reason || ''}`,
      '',
      'Xac nhan cua Ban Quan ly Chung cu BlueMoon',
    ]);
  },

  // A26 · GET /residency-reports/roster (JSON)
  async getResidencyRoster(query: RosterQuery = {}): Promise<RosterResult> {
    await delay();
    const asOf = query.asOf || todayISO();
    let list = [...mockDb.residents];
    if (query.apartmentId) list = list.filter((r) => r.apartmentId === Number(query.apartmentId));
    if (query.residencyStatus)
      list = list.filter((r) => r.residencyStatus === query.residencyStatus);

    const rosterRows: RosterRow[] = list.map((r) => {
      const apt = mockDb.apartments.find((a) => a.id === r.apartmentId);
      return {
        residentId: r.id,
        fullName: r.fullName,
        cccd: r.cccd,
        apartmentId: r.apartmentId,
        apartmentCode: apt?.code || `#${r.apartmentId}`,
        householdBookId: r.householdBookId,
        relationship: r.relationship,
        residencyStatus: r.residencyStatus,
        events: mockDb.residencyEvents.filter((e) => e.residentId === r.id),
      };
    });

    return {
      asOf,
      rows: paginate(rosterRows, query.page, query.size),
    };
  },

  // A26 · GET /residency-reports/roster?format=xlsx
  async exportResidencyRosterXlsx(query: RosterQuery = {}): Promise<Blob> {
    await delay();
    const result = await this.getResidencyRoster({ ...query, page: 0, size: 100 });
    return createMockExcelBlob(
      ['Mã căn', 'Họ và tên', 'CCCD', 'Quan hệ', 'Trạng thái cư trú', 'Số biến động'],
      result.rows.items.map((r) => [
        r.apartmentCode,
        r.fullName,
        `'${r.cccd}`,
        RELATIONSHIP_LABELS[r.relationship],
        RESIDENCY_STATUS_LABELS[r.residencyStatus].label,
        r.events.length,
      ]),
    );
  },
};
