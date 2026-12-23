import { apiClient, fetchBinaryBlob } from '@/lib/axios';
import type {
  BalanceReportQuery,
  BalanceResult,
  CollectionReport,
  CollectionReportQuery,
  DonationReport,
  DonationReportQuery,
} from '@/features/report/types';

/** Báo cáo thu tiền, công nợ và đóng góp (C06–C08): gọi backend thật. */
export const reportsLive = {
  // ==========================================================================
  // Trung tâm Báo cáo (C06–C08)
  // ==========================================================================

  // C06 · GET /reports/collections
  async getCollectionReport(query: CollectionReportQuery): Promise<CollectionReport> {
    const { data } = await apiClient.get<CollectionReport>('/reports/collections', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  async exportCollectionReport(
    query: CollectionReportQuery,
    format: 'xlsx' | 'pdf',
  ): Promise<Blob> {
    return fetchBinaryBlob('/reports/collections', { ...query, format });
  },

  // C07 · GET /reports/apartment-balances
  async getApartmentBalances(query: BalanceReportQuery): Promise<BalanceResult> {
    const { data } = await apiClient.get<BalanceResult>('/reports/apartment-balances', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  async exportApartmentBalances(
    query: BalanceReportQuery,
    format: 'xlsx' | 'pdf',
  ): Promise<Blob> {
    return fetchBinaryBlob('/reports/apartment-balances', {
      period: query.period,
      asOf: query.asOf,
      floor: query.floor,
      apartmentType: query.apartmentType,
      status: query.status,
      format,
    });
  },

  // C08 · GET /reports/donations
  async getDonationReport(query: DonationReportQuery): Promise<DonationReport> {
    const { data } = await apiClient.get<DonationReport>('/reports/donations', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  async exportDonationReport(
    query: DonationReportQuery,
    format: 'xlsx' | 'pdf',
  ): Promise<Blob> {
    return fetchBinaryBlob('/reports/donations', {
      campaignId: query.campaignId,
      audience: query.audience || 'internal',
      format,
    });
  },
};
