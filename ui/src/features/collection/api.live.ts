import { apiClient, fetchBinaryBlob } from '@/lib/axios';
import type {
  CreateReceipt,
  DebtQuery,
  DebtSummary,
  ReceiptDetail,
  ReceiptListQuery,
  ReceiptRow,
} from '@/features/collection/types';
import type { Id, Page } from '@/lib/types';

/** Công nợ và phiếu thu (C01–C05): gọi backend thật. */
export const collectionsLive = {
  // ==========================================================================
  // Tra nợ & Thu tiền (C01–C02)
  // ==========================================================================

  // C01 · GET /debts
  async getDebts(query: DebtQuery): Promise<DebtSummary> {
    const { data } = await apiClient.get<DebtSummary>('/debts', { params: query });
    return data;
  },

  // C02 · POST /receipts (bắt buộc Header Idempotency-Key: UUID v4)
  async createReceipt(
    payload: CreateReceipt,
    idempotencyKey: string,
  ): Promise<{ receipt: ReceiptDetail; isReplay: boolean }> {
    const res = await apiClient.post<ReceiptDetail>('/receipts', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
      // Để màn hình C02 tự xử lý riêng 409 conflict & nút Thử lại
      ...({ suppressErrorToast: true } as Record<string, unknown>),
    });
    return { receipt: res.data, isReplay: res.status === 200 };
  },

  // ==========================================================================
  // Tra cứu & In phiếu thu (C03–C05)
  // ==========================================================================

  // C03 · GET /receipts
  async getReceipts(query: ReceiptListQuery = {}): Promise<Page<ReceiptRow>> {
    const { data } = await apiClient.get<Page<ReceiptRow>>('/receipts', { params: query });
    return data;
  },

  // C04 · GET /receipts/{id}
  async getReceiptDetail(id: Id): Promise<ReceiptDetail> {
    const { data } = await apiClient.get<ReceiptDetail>(`/receipts/${id}`);
    return data;
  },

  // C05 · GET /receipts/{id}/pdf
  async getReceiptPdf(id: Id): Promise<Blob> {
    return fetchBinaryBlob(`/receipts/${id}/pdf`);
  },
};
