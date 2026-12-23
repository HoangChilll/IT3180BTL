import { apiClient, fetchBinaryBlob } from '@/lib/axios';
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
  SplitBook,
  SplitResult,
  UpdateApartment,
  UpdateBook,
  UpdateResident,
} from '@/features/residency/types';
import type { ISODate, Id, Page, PageQuery } from '@/lib/types';

/** Căn hộ, sổ hộ, cư dân và biến động cư trú (A07–A26): gọi backend thật. */
export const residencyLive = {
  // ==========================================================================
  // Căn hộ (A07–A10)
  // ==========================================================================

  // A07 · GET /apartments
  async getApartments(query: ApartmentListQuery = {}): Promise<Page<ApartmentRow>> {
    const { data } = await apiClient.get<Page<ApartmentRow>>('/apartments', { params: query });
    return data;
  },

  // A08 · GET /apartments/{id}
  async getApartmentDetail(id: Id): Promise<ApartmentDetail> {
    const { data } = await apiClient.get<ApartmentDetail>(`/apartments/${id}`);
    return data;
  },

  // A09 · POST /apartments
  async createApartment(payload: CreateApartment): Promise<ApartmentDetail> {
    const { data } = await apiClient.post<ApartmentDetail>('/apartments', payload);
    return data;
  },

  // A10 · PATCH /apartments/{id}
  async updateApartment(id: Id, payload: UpdateApartment): Promise<ApartmentDetail> {
    const { data } = await apiClient.patch<ApartmentDetail>(`/apartments/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Sổ hộ khẩu & Người đại diện (A11–A17)
  // ==========================================================================

  // A11 · GET /apartments/{id}/household-books
  async getHouseholdBooks(apartmentId: Id, query: PageQuery = {}): Promise<Page<BookRow>> {
    const { data } = await apiClient.get<Page<BookRow>>(
      `/apartments/${apartmentId}/household-books`,
      { params: query },
    );
    return data;
  },

  // A12 · GET /household-books/{id}
  async getHouseholdBookDetail(bookId: Id, asOf?: ISODate): Promise<BookDetail> {
    const { data } = await apiClient.get<BookDetail>(`/household-books/${bookId}`, {
      params: asOf ? { asOf } : undefined,
    });
    return data;
  },

  // A13 · POST /apartments/{id}/household-books
  async openHouseholdBook(apartmentId: Id, payload: OpenBook): Promise<BookDetail> {
    const { data } = await apiClient.post<BookDetail>(
      `/apartments/${apartmentId}/household-books`,
      payload,
    );
    return data;
  },

  // A14 · PATCH /household-books/{id}
  async updateHouseholdBook(bookId: Id, payload: UpdateBook): Promise<BookDetail> {
    const { data } = await apiClient.patch<BookDetail>(`/household-books/${bookId}`, payload);
    return data;
  },

  // A15 · GET /apartments/{id}/representatives
  async getRepresentatives(
    apartmentId: Id,
    query: RepresentativeListQuery = {},
  ): Promise<Page<Representative>> {
    const { data } = await apiClient.get<Page<Representative>>(
      `/apartments/${apartmentId}/representatives`,
      { params: query },
    );
    return data;
  },

  // A16 · POST /household-books/{id}/representative-changes
  async changeRepresentative(bookId: Id, payload: ChangeRepresentative): Promise<Representative> {
    const { data } = await apiClient.post<Representative>(
      `/household-books/${bookId}/representative-changes`,
      payload,
    );
    return data;
  },

  // A17 · POST /household-books/{id}/splits
  async splitHouseholdBook(bookId: Id, payload: SplitBook): Promise<SplitResult> {
    const { data } = await apiClient.post<SplitResult>(`/household-books/${bookId}/splits`, payload);
    return data;
  },

  // ==========================================================================
  // Hồ sơ cư dân (A18–A21)
  // ==========================================================================

  // A18 · GET /residents
  async getResidents(query: ResidentListQuery = {}): Promise<Page<ResidentRow>> {
    const { data } = await apiClient.get<Page<ResidentRow>>('/residents', { params: query });
    return data;
  },

  // A19 · GET /residents/{id}
  async getResidentDetail(id: Id): Promise<ResidentDetail> {
    const { data } = await apiClient.get<ResidentDetail>(`/residents/${id}`);
    return data;
  },

  // A20 · POST /household-books/{id}/members
  async addMemberToBook(bookId: Id, payload: AddMember): Promise<MembershipResult> {
    const { data } = await apiClient.post<MembershipResult>(
      `/household-books/${bookId}/members`,
      payload,
    );
    return data;
  },

  // A21 · PATCH /residents/{id}
  async updateResident(id: Id, payload: UpdateResident): Promise<ResidentDetail> {
    const { data } = await apiClient.patch<ResidentDetail>(`/residents/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Biến động & Báo cáo cư trú (A22–A26)
  // ==========================================================================

  // A22 · POST /residents/{id}/residency-events
  async recordResidencyEvent(residentId: Id, payload: RecordEvent): Promise<EventRow> {
    const { data } = await apiClient.post<EventRow>(
      `/residents/${residentId}/residency-events`,
      payload,
    );
    return data;
  },

  // A23 · GET /residency-events
  async getResidencyEvents(query: ResidencyEventQuery = {}): Promise<Page<EventRow>> {
    const { data } = await apiClient.get<Page<EventRow>>('/residency-events', { params: query });
    return data;
  },

  // A24 · PATCH /residency-events/{id}
  async endResidencyEvent(eventId: Id, payload: EndEvent): Promise<EventRow> {
    const { data } = await apiClient.patch<EventRow>(`/residency-events/${eventId}`, payload);
    return data;
  },

  // A25 · GET /residency-events/{id}/declaration (PDF blob)
  async getDeclarationPdf(eventId: Id): Promise<Blob> {
    return fetchBinaryBlob(`/residency-events/${eventId}/declaration`, { format: 'pdf' });
  },

  // A26 · GET /residency-reports/roster (JSON)
  async getResidencyRoster(query: RosterQuery = {}): Promise<RosterResult> {
    const { data } = await apiClient.get<RosterResult>('/residency-reports/roster', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  // A26 · GET /residency-reports/roster?format=xlsx
  async exportResidencyRosterXlsx(query: RosterQuery = {}): Promise<Blob> {
    return fetchBinaryBlob('/residency-reports/roster', {
      apartmentId: query.apartmentId,
      residencyStatus: query.residencyStatus,
      asOf: query.asOf,
      format: 'xlsx',
    });
  },
};
