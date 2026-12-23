import { apiClient } from '@/lib/axios';
import type {
  Campaign,
  CampaignListQuery,
  CreateCampaign,
  CreateRate,
  CreateUtility,
  CreateVehicle,
  GenerateInvoices,
  GenerationResult,
  InvoiceDetail,
  InvoiceListQuery,
  InvoiceRow,
  RateListQuery,
  RateRow,
  Statement,
  StatementQuery,
  UpdateCampaign,
  UpdateUtility,
  UpdateVehicle,
  UtilityDetail,
  UtilityListQuery,
  VehicleDetail,
  VehicleListQuery,
} from '@/features/billing/types';
import type { Id, Page } from '@/lib/types';

/** Đơn giá, đợt đóng góp và hóa đơn phí (B01–B10): gọi backend thật. */
export const billingLive = {
  // ==========================================================================
  // Đơn giá dịch vụ (B01–B02)
  // ==========================================================================

  // B01 · GET /fee-rates
  async getFeeRates(query: RateListQuery = {}): Promise<Page<RateRow>> {
    const { data } = await apiClient.get<Page<RateRow>>('/fee-rates', { params: query });
    return data;
  },

  // B02 · POST /fee-rates
  async createFeeRate(payload: CreateRate): Promise<RateRow> {
    const { data } = await apiClient.post<RateRow>('/fee-rates', payload);
    return data;
  },

  // ==========================================================================
  // Đợt đóng góp (B03–B06)
  // ==========================================================================

  // B03 · GET /donation-campaigns
  async getCampaigns(query: CampaignListQuery = {}): Promise<Page<Campaign>> {
    const { data } = await apiClient.get<Page<Campaign>>('/donation-campaigns', { params: query });
    return data;
  },

  // B04 · GET /donation-campaigns/{id}
  async getCampaignDetail(id: Id): Promise<Campaign> {
    const { data } = await apiClient.get<Campaign>(`/donation-campaigns/${id}`);
    return data;
  },

  // B05 · POST /donation-campaigns
  async createCampaign(payload: CreateCampaign): Promise<Campaign> {
    const { data } = await apiClient.post<Campaign>('/donation-campaigns', payload);
    return data;
  },

  // B06 · PATCH /donation-campaigns/{id}
  async updateCampaign(id: Id, payload: UpdateCampaign): Promise<Campaign> {
    const { data } = await apiClient.patch<Campaign>(`/donation-campaigns/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Hóa đơn phí & Bảng kê (B07–B10)
  // ==========================================================================

  // B07 · POST /fee-invoices/generate
  async generateInvoices(payload: GenerateInvoices): Promise<GenerationResult> {
    const { data } = await apiClient.post<GenerationResult>('/fee-invoices/generate', payload);
    return data;
  },

  // B08 · GET /fee-invoices
  async getInvoices(query: InvoiceListQuery = {}): Promise<Page<InvoiceRow>> {
    const { data } = await apiClient.get<Page<InvoiceRow>>('/fee-invoices', { params: query });
    return data;
  },

  // B09 · GET /fee-invoices/{id}
  async getInvoiceDetail(id: Id): Promise<InvoiceDetail> {
    const { data } = await apiClient.get<InvoiceDetail>(`/fee-invoices/${id}`);
    return data;
  },

  // B10 · GET /fee-statements
  async getFeeStatement(query: StatementQuery): Promise<Statement> {
    const { data } = await apiClient.get<Statement>('/fee-statements', { params: query });
    return data;
  },
};

/** Xe gửi hầm và hóa đơn thu hộ (V2-B01–V2-B08): gọi backend thật. */
export const vehicleUtilityLive = {
  // ==========================================================================
  // Quản lý Xe — Giai đoạn 2 (V2-B01–V2-B04)
  // ==========================================================================

  // V2-B01 · GET /vehicles
  async getVehicles(query: VehicleListQuery = {}): Promise<Page<VehicleDetail>> {
    const { data } = await apiClient.get<Page<VehicleDetail>>('/vehicles', { params: query });
    return data;
  },

  // V2-B02 · POST /vehicles
  async createVehicle(payload: CreateVehicle): Promise<VehicleDetail> {
    const { data } = await apiClient.post<VehicleDetail>('/vehicles', payload);
    return data;
  },

  // V2-B03 · GET /vehicles/{id}
  async getVehicleDetail(id: Id): Promise<VehicleDetail> {
    const { data } = await apiClient.get<VehicleDetail>(`/vehicles/${id}`);
    return data;
  },

  // V2-B04 · PATCH /vehicles/{id}
  async updateVehicle(id: Id, payload: UpdateVehicle): Promise<VehicleDetail> {
    const { data } = await apiClient.patch<VehicleDetail>(`/vehicles/${id}`, payload);
    return data;
  },

  // ==========================================================================
  // Hóa đơn thu hộ Điện/Nước/Internet — Giai đoạn 2 (V2-B05–V2-B08)
  // ==========================================================================

  // V2-B05 · GET /utility-bills
  async getUtilityBills(query: UtilityListQuery = {}): Promise<Page<UtilityDetail>> {
    const { data } = await apiClient.get<Page<UtilityDetail>>('/utility-bills', { params: query });
    return data;
  },

  // V2-B06 · POST /utility-bills
  async createUtilityBill(payload: CreateUtility): Promise<UtilityDetail> {
    const { data } = await apiClient.post<UtilityDetail>('/utility-bills', payload);
    return data;
  },

  // V2-B07 · GET /utility-bills/{id}
  async getUtilityBillDetail(id: Id): Promise<UtilityDetail> {
    const { data } = await apiClient.get<UtilityDetail>(`/utility-bills/${id}`);
    return data;
  },

  // V2-B08 · PATCH /utility-bills/{id}
  async updateUtilityBill(id: Id, payload: UpdateUtility): Promise<UtilityDetail> {
    const { data } = await apiClient.patch<UtilityDetail>(`/utility-bills/${id}`, payload);
    return data;
  },
};
