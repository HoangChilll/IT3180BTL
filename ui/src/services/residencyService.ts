import { apiClient, AppApiError, fetchBinaryBlob, isMockEnabled } from '@/lib/axios';
import { formatDate, nowISODateTime, todayISO } from '@/lib/format';
import { createMockExcelBlob, createMockPdfBlob } from '@/services/mock/blobHelper';
import { mockDb, mockRoles, paginate } from '@/services/mock/db';
import type {
  AddMember,
  ApartmentDetail,
  ApartmentListQuery,
  ApartmentRow,
  BookDetail,
  BookRow,
  ChangeRepresentative,
  CreateApartment,
  CreateStaff,
  EndEvent,
  EventRow,
  Id,
  ISODate,
  MembershipResult,
  OpenBook,
  Page,
  PageQuery,
  RecordEvent,
  Representative,
  RepresentativeListQuery,
  ResidencyEventQuery,
  ResidentDetail,
  ResidentListQuery,
  ResidentRow,
  RoleResponse,
  RosterQuery,
  RosterResult,
  RosterRow,
  SplitBook,
  SplitResult,
  StaffDetail,
  StaffListQuery,
  StaffRow,
  UpdateApartment,
  UpdateBook,
  UpdateResident,
  UpdateStaff,
  UpdateStaffStatus,
} from '@/types/api';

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

export const residencyService = {
  // ==========================================================================
  // Tài khoản cán bộ (A01–A06)
  // ==========================================================================

  // A01 · GET /admin/roles
  async getRoles(): Promise<RoleResponse[]> {
    if (isMockEnabled()) {
      await delay();
      return mockRoles;
    }
    const { data } = await apiClient.get<RoleResponse[]>('/admin/roles');
    return data;
  },

  // A02 · GET /admin/users
  async getStaffList(query: StaffListQuery = {}): Promise<Page<StaffRow>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.staff];
      if (query.q) {
        const q = query.q.toLowerCase();
        list = list.filter(
          (u) => u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q),
        );
      }
      if (query.roleCode) list = list.filter((u) => u.roleCode === query.roleCode);
      if (query.status) list = list.filter((u) => u.status === query.status);
      return paginate(
        list.map(({ id, username, fullName, roleCode, status }) => ({
          id,
          username,
          fullName,
          roleCode,
          status,
        })),
        query.page,
        query.size,
      );
    }
    const { data } = await apiClient.get<Page<StaffRow>>('/admin/users', { params: query });
    return data;
  },

  // A03 · GET /admin/users/{id}
  async getStaffDetail(id: Id): Promise<StaffDetail> {
    if (isMockEnabled()) {
      await delay();
      const user = mockDb.staff.find((u) => u.id === id);
      if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
      return user;
    }
    const { data } = await apiClient.get<StaffDetail>(`/admin/users/${id}`);
    return data;
  },

  // A04 · POST /admin/users
  async createStaff(payload: CreateStaff): Promise<StaffDetail> {
    if (isMockEnabled()) {
      await delay();
      if (mockDb.staff.some((u) => u.username.toLowerCase() === payload.username.toLowerCase())) {
        throw new AppApiError(409, 'USERNAME_EXISTS', 'Tên đăng nhập đã tồn tại trong hệ thống.');
      }
      const created: StaffDetail = {
        id: ++mockDb.nextId,
        username: payload.username,
        fullName: payload.fullName,
        roleCode: payload.roleCode,
        status: 'ACTIVE',
        email: payload.email || null,
        phone: payload.phone || null,
        lockedReason: null,
        createdAt: nowISODateTime(),
        lastLoginAt: null,
      };
      mockDb.staff.unshift(created);
      mockDb.passwords.set(created.username, payload.initialPassword);
      return created;
    }
    const { data } = await apiClient.post<StaffDetail>('/admin/users', payload);
    return data;
  },

  // A05 · PATCH /admin/users/{id}
  async updateStaff(id: Id, payload: UpdateStaff): Promise<StaffDetail> {
    if (isMockEnabled()) {
      await delay();
      const user = mockDb.staff.find((u) => u.id === id);
      if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
      Object.assign(user, payload);
      return { ...user };
    }
    const { data } = await apiClient.patch<StaffDetail>(`/admin/users/${id}`, payload);
    return data;
  },

  // A06 · PATCH /admin/users/{id}/status
  async updateStaffStatus(id: Id, payload: UpdateStaffStatus): Promise<StaffDetail> {
    if (isMockEnabled()) {
      await delay();
      const user = mockDb.staff.find((u) => u.id === id);
      if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
      if (payload.status === 'LOCKED' && !payload.reason?.trim()) {
        throw new AppApiError(400, 'REASON_REQUIRED', 'Vui lòng nhập lý do khóa tài khoản.');
      }
      user.status = payload.status;
      user.lockedReason = payload.status === 'LOCKED' ? payload.reason!.trim() : null;
      return { ...user };
    }
    const { data } = await apiClient.patch<StaffDetail>(`/admin/users/${id}/status`, payload);
    return data;
  },

  // POST /admin/users/{id}/password-reset
  async resetStaffPassword(id: Id, newPassword: string): Promise<void> {
    if (isMockEnabled()) {
      await delay();
      const user = mockDb.staff.find((u) => u.id === id);
      if (!user) throw new AppApiError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản cán bộ.');
      mockDb.passwords.set(user.username, newPassword);
      user.failedAttempts = 0;
      user.lockedUntil = null;
      return;
    }
    await apiClient.post(`/admin/users/${id}/password-reset`, { newPassword });
  },

  // ==========================================================================
  // Căn hộ (A07–A10)
  // ==========================================================================

  // A07 · GET /apartments
  async getApartments(query: ApartmentListQuery = {}): Promise<Page<ApartmentRow>> {
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.get<Page<ApartmentRow>>('/apartments', { params: query });
    return data;
  },

  // A08 · GET /apartments/{id}
  async getApartmentDetail(id: Id): Promise<ApartmentDetail> {
    if (isMockEnabled()) {
      await delay();
      const apt = mockDb.apartments.find((a) => a.id === id);
      if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
      return { ...apt };
    }
    const { data } = await apiClient.get<ApartmentDetail>(`/apartments/${id}`);
    return data;
  },

  // A09 · POST /apartments
  async createApartment(payload: CreateApartment): Promise<ApartmentDetail> {
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.post<ApartmentDetail>('/apartments', payload);
    return data;
  },

  // A10 · PATCH /apartments/{id}
  async updateApartment(id: Id, payload: UpdateApartment): Promise<ApartmentDetail> {
    if (isMockEnabled()) {
      await delay();
      const apt = mockDb.apartments.find((a) => a.id === id);
      if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
      Object.assign(apt, payload);
      return { ...apt };
    }
    const { data } = await apiClient.patch<ApartmentDetail>(`/apartments/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Sổ hộ khẩu & Người đại diện (A11–A17)
  // ==========================================================================

  // A11 · GET /apartments/{id}/household-books
  async getHouseholdBooks(apartmentId: Id, query: PageQuery = {}): Promise<Page<BookRow>> {
    if (isMockEnabled()) {
      await delay();
      const list = mockDb.householdBooks.filter((b) => b.apartmentId === apartmentId);
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<BookRow>>(
      `/apartments/${apartmentId}/household-books`,
      { params: query },
    );
    return data;
  },

  // A12 · GET /household-books/{id}
  async getHouseholdBookDetail(bookId: Id, asOf?: ISODate): Promise<BookDetail> {
    if (isMockEnabled()) {
      await delay();
      return buildBookDetail(bookId, asOf || todayISO());
    }
    const { data } = await apiClient.get<BookDetail>(`/household-books/${bookId}`, {
      params: asOf ? { asOf } : undefined,
    });
    return data;
  },

  // A13 · POST /apartments/{id}/household-books
  async openHouseholdBook(apartmentId: Id, payload: OpenBook): Promise<BookDetail> {
    if (isMockEnabled()) {
      await delay();
      const apt = mockDb.apartments.find((a) => a.id === apartmentId);
      if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
      if (mockDb.householdBooks.some((b) => b.apartmentId === apartmentId && !b.closedOn)) {
        throw new AppApiError(
          409,
          'ACTIVE_BOOK_EXISTS',
          'Căn hộ đang có sổ hộ khẩu mở. Cần đóng sổ cũ trước khi cấp sổ mới (uq_books_active_apartment).',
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
    }
    const { data } = await apiClient.post<BookDetail>(
      `/apartments/${apartmentId}/household-books`,
      payload,
    );
    return data;
  },

  // A14 · PATCH /household-books/{id}
  async updateHouseholdBook(bookId: Id, payload: UpdateBook): Promise<BookDetail> {
    if (isMockEnabled()) {
      await delay();
      const book = mockDb.householdBooks.find((b) => b.id === bookId);
      if (!book) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ hộ khẩu.');
      if (payload.closedOn && payload.closedOn <= (payload.issuedOn ?? book.issuedOn)) {
        throw new AppApiError(
          400,
          'INVALID_CLOSED_DATE',
          'Ngày đóng sổ phải lớn hơn ngày cấp sổ (closed_on > issued_on).',
        );
      }
      Object.assign(book, payload);
      return buildBookDetail(bookId);
    }
    const { data } = await apiClient.patch<BookDetail>(`/household-books/${bookId}`, payload);
    return data;
  },

  // A15 · GET /apartments/{id}/representatives
  async getRepresentatives(
    apartmentId: Id,
    query: RepresentativeListQuery = {},
  ): Promise<Page<Representative>> {
    if (isMockEnabled()) {
      await delay();
      let list = mockDb.representatives.filter((r) => r.apartmentId === apartmentId);
      if (query.asOf) {
        list = list.filter(
          (r) => r.effectiveDate <= query.asOf! && (!r.endDate || r.endDate >= query.asOf!),
        );
      }
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<Representative>>(
      `/apartments/${apartmentId}/representatives`,
      { params: query },
    );
    return data;
  },

  // A16 · POST /household-books/{id}/representative-changes
  async changeRepresentative(bookId: Id, payload: ChangeRepresentative): Promise<Representative> {
    if (isMockEnabled()) {
      await delay();
      const book = mockDb.householdBooks.find((b) => b.id === bookId);
      if (!book) throw new AppApiError(404, 'BOOK_NOT_FOUND', 'Không tìm thấy sổ hộ khẩu.');
      if (payload.effectiveDate > todayISO()) {
        throw new AppApiError(
          400,
          'FUTURE_DATE_NOT_SUPPORTED',
          'V1.0 chỉ cho phép đổi người đại diện tại ngày hiện tại hoặc quá khứ hợp lệ (không xếp lịch tương lai).',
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
    }
    const { data } = await apiClient.post<Representative>(
      `/household-books/${bookId}/representative-changes`,
      payload,
    );
    return data;
  },

  // A17 · POST /household-books/{id}/splits
  async splitHouseholdBook(bookId: Id, payload: SplitBook): Promise<SplitResult> {
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.post<SplitResult>(`/household-books/${bookId}/splits`, payload);
    return data;
  },

  // ==========================================================================
  // Hồ sơ cư dân (A18–A21)
  // ==========================================================================

  // A18 · GET /residents
  async getResidents(query: ResidentListQuery = {}): Promise<Page<ResidentRow>> {
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.get<Page<ResidentRow>>('/residents', { params: query });
    return data;
  },

  // A19 · GET /residents/{id}
  async getResidentDetail(id: Id): Promise<ResidentDetail> {
    if (isMockEnabled()) {
      await delay();
      const res = mockDb.residents.find((r) => r.id === id);
      if (!res) throw new AppApiError(404, 'RESIDENT_NOT_FOUND', 'Không tìm thấy hồ sơ cư dân.');
      return { ...res };
    }
    const { data } = await apiClient.get<ResidentDetail>(`/residents/${id}`);
    return data;
  },

  // A20 · POST /household-books/{id}/members
  async addMemberToBook(bookId: Id, payload: AddMember): Promise<MembershipResult> {
    if (isMockEnabled()) {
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
          'Mỗi sổ hộ khẩu chỉ có tối đa một chủ hộ (HEAD) hiện hành.',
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
    }
    const { data } = await apiClient.post<MembershipResult>(
      `/household-books/${bookId}/members`,
      payload,
    );
    return data;
  },

  // A21 · PATCH /residents/{id}
  async updateResident(id: Id, payload: UpdateResident): Promise<ResidentDetail> {
    if (isMockEnabled()) {
      await delay();
      const res = mockDb.residents.find((r) => r.id === id);
      if (!res) throw new AppApiError(404, 'RESIDENT_NOT_FOUND', 'Không tìm thấy cư dân.');
      Object.assign(res, payload);
      return { ...res };
    }
    const { data } = await apiClient.patch<ResidentDetail>(`/residents/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Biến động & Báo cáo cư trú (A22–A26)
  // ==========================================================================

  // A22 · POST /residents/{id}/residency-events
  async recordResidencyEvent(residentId: Id, payload: RecordEvent): Promise<EventRow> {
    if (isMockEnabled()) {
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
        if (payload.destinationApartmentId) {
          res.apartmentId = payload.destinationApartmentId;
          if (payload.destinationRelationship) res.relationship = payload.destinationRelationship;
        } else {
          res.residencyStatus = 'MOVED_OUT';
          res.householdBookId = null;
        }
      }
      return ev;
    }
    const { data } = await apiClient.post<EventRow>(
      `/residents/${residentId}/residency-events`,
      payload,
    );
    return data;
  },

  // A23 · GET /residency-events
  async getResidencyEvents(query: ResidencyEventQuery = {}): Promise<Page<EventRow>> {
    if (isMockEnabled()) {
      await delay();
      let list = [...mockDb.residencyEvents];
      if (query.residentId) list = list.filter((e) => e.residentId === Number(query.residentId));
      if (query.apartmentId) list = list.filter((e) => e.apartmentId === Number(query.apartmentId));
      if (query.eventType) list = list.filter((e) => e.eventType === query.eventType);
      if (query.fromDate) list = list.filter((e) => e.fromDate >= query.fromDate!);
      if (query.toDate) list = list.filter((e) => e.fromDate <= query.toDate!);
      return paginate(list, query.page, query.size);
    }
    const { data } = await apiClient.get<Page<EventRow>>('/residency-events', { params: query });
    return data;
  },

  // A24 · PATCH /residency-events/{id}
  async endResidencyEvent(eventId: Id, payload: EndEvent): Promise<EventRow> {
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.patch<EventRow>(`/residency-events/${eventId}`, payload);
    return data;
  },

  // A25 · GET /residency-events/{id}/declaration (PDF blob)
  async getDeclarationPdf(eventId: Id): Promise<Blob> {
    if (isMockEnabled()) {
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
    }
    return fetchBinaryBlob(`/residency-events/${eventId}/declaration`, { format: 'pdf' });
  },

  // A26 · GET /residency-reports/roster (JSON)
  async getResidencyRoster(query: RosterQuery = {}): Promise<RosterResult> {
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.get<RosterResult>('/residency-reports/roster', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  // A26 · GET /residency-reports/roster?format=xlsx
  async exportResidencyRosterXlsx(query: RosterQuery = {}): Promise<Blob> {
    if (isMockEnabled()) {
      await delay();
      const result = await this.getResidencyRoster({ ...query, page: 0, size: 100 });
      return createMockExcelBlob(
        ['Mã căn', 'Họ và tên', 'CCCD', 'Quan hệ', 'Trạng thái cư trú', 'Số biến động'],
        result.rows.items.map((r) => [
          r.apartmentCode,
          r.fullName,
          `'${r.cccd}`,
          r.relationship,
          r.residencyStatus,
          r.events.length,
        ]),
      );
    }
    return fetchBinaryBlob('/residency-reports/roster', {
      apartmentId: query.apartmentId,
      residencyStatus: query.residencyStatus,
      asOf: query.asOf,
      format: 'xlsx',
    });
  },
};
