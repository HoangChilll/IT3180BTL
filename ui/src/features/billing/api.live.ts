import { apiClient } from '@/lib/axios';
import type {
  Campaign,
  CampaignListQuery,
  CreateCampaign,
  CreateRate,
  GenerateInvoices,
  GenerationResult,
  Id,
  InvoiceDetail,
  InvoiceListQuery,
  InvoiceRow,
  Page,
  RateListQuery,
  RateRow,
  Statement,
  StatementQuery,
  UpdateCampaign,
} from '@/types/api';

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
