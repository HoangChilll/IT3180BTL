import { AppApiError } from '@/lib/axios';
import { UTILITY_TYPE_LABELS } from '@/lib/labels';
import { formatPeriod, formatDateTime, formatVND, nowISODateTime, todayISO } from '@/lib/format';
import { createMockPdfBlob } from '@/mock/files';
import { mockDb, paginate } from '@/mock/db';
import type {
  CreateReceipt,
  DebtLine,
  DebtQuery,
  DebtSummary,
  ReceiptDetail,
  ReceiptLine,
  ReceiptListQuery,
  ReceiptRow,
} from '@/features/collection/types';
import type { SessionDTO } from '@/features/staff/types';
import type { Id, Page } from '@/lib/types';
import type { collectionsLive } from './api.live';

/** Người đang đăng nhập, như backend lấy từ phiên. */
function currentCashier(): { cashierId: Id; cashierName: string } {
  const session = JSON.parse(localStorage.getItem('bluemoon_session') ?? 'null') as SessionDTO | null;
  return { cashierId: session?.userId ?? 0, cashierName: session?.fullName ?? '' };
}

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

/** Công nợ và phiếu thu (C01–C05): dữ liệu mẫu trong trình duyệt, không cần backend. */
export const collectionsMock: typeof collectionsLive = {
  // ==========================================================================
  // Tra nợ & Thu tiền (C01–C02)
  // ==========================================================================

  // C01 · GET /debts
  async getDebts(query: DebtQuery): Promise<DebtSummary> {
    await delay();
    const apt = mockDb.apartments.find(
      (a) => a.code.toLowerCase() === query.apartmentCode.trim().toLowerCase(),
    );
    if (!apt) {
      throw new AppApiError(
        404,
        'APARTMENT_NOT_FOUND',
        `Không tìm thấy căn hộ có mã "${query.apartmentCode}".`,
      );
    }

    const invoiceDebts: DebtLine[] = mockDb.invoices
      .filter(
        (i) =>
          i.apartmentId === apt.id &&
          i.period <= query.throughPeriod &&
          i.outstanding > 0,
      )
      .map((i) => ({
        sourceKind: 'INVOICE',
        sourceId: i.id,
        period: i.period,
        label: i.title,
        amount: i.amount,
        paidAmount: i.paidAmount,
        outstanding: i.outstanding,
        status: i.status,
      }));

    const utilityDebts: DebtLine[] = mockDb.utilityBills
      .filter(
        (u) =>
          u.apartmentId === apt.id &&
          u.period <= query.throughPeriod &&
          u.outstanding > 0,
      )
      .map((u) => ({
        sourceKind: 'UTILITY',
        sourceId: u.id,
        period: u.period,
        label: `Thu hộ ${u.utilityType === 'ELECTRICITY' ? 'Điện' : u.utilityType === 'WATER' ? 'Nước' : 'Internet'} (${u.provider})`,
        amount: u.amount,
        paidAmount: u.paidAmount,
        outstanding: u.outstanding,
        status: u.status,
      }));

    const items = [...invoiceDebts, ...utilityDebts];
    const totalOutstanding = items.reduce((sum, x) => sum + x.outstanding, 0);

    return {
      apartmentId: apt.id,
      apartmentCode: apt.code,
      representativeName: apt.representativeName,
      area: apt.area,
      throughPeriod: query.throughPeriod,
      items,
      totalOutstanding,
    };
  },

  // C02 · POST /receipts (bắt buộc Header Idempotency-Key: UUID v4)
  async createReceipt(
    payload: CreateReceipt,
    idempotencyKey: string,
  ): Promise<{ receipt: ReceiptDetail; isReplay: boolean }> {
    await delay(250);
    const payloadHash = JSON.stringify(payload);
    const existing = mockDb.idempotencyStore.get(idempotencyKey);
    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        throw new AppApiError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'Mã giao dịch đã được dùng cho một nội dung thu khác. Vui lòng tạo giao dịch mới.',
        );
      }
      return { receipt: existing.receipt, isReplay: true };
    }

    const apt = mockDb.apartments.find((a) => a.id === payload.apartmentId);
    if (!apt) throw new AppApiError(404, 'APARTMENT_NOT_FOUND', 'Không tìm thấy căn hộ.');
    if (!payload.items.length) {
      throw new AppApiError(400, 'EMPTY_ITEMS', 'Phiếu thu phải có ít nhất một khoản thu.');
    }
    const seenKeys = new Set<string>();
    for (const item of payload.items) {
      const k = `${item.sourceKind}:${item.sourceId}`;
      if (seenKeys.has(k)) {
        throw new AppApiError(400, 'DUPLICATE_RECEIPT_ITEM', 'Không được gửi trùng cùng một khoản thu trên cùng phiếu.');
      }
      seenKeys.add(k);
    }

    const receiptLines: ReceiptLine[] = [];

    for (const item of payload.items) {
      if (item.amount <= 0) {
        throw new AppApiError(400, 'INVALID_AMOUNT', 'Số tiền mỗi dòng thu phải lớn hơn 0.');
      }

      if (item.sourceKind === 'INVOICE') {
        const inv = mockDb.invoices.find((i) => i.id === item.sourceId);
        if (!inv) throw new AppApiError(404, 'INVOICE_NOT_FOUND', 'Hóa đơn phí không tồn tại.');
        if (item.amount > inv.outstanding) {
          throw new AppApiError(
            400,
            'OVERPAYMENT',
            `Số tiền thu vượt quá số còn nợ của "${inv.title}".`,
          );
        }
        inv.paidAmount += item.amount;
        inv.outstanding -= item.amount;
        inv.status = inv.outstanding === 0 ? 'PAID' : 'PARTIAL';
        receiptLines.push({
          id: ++mockDb.nextId,
          sourceKind: 'INVOICE',
          sourceId: inv.id,
          description: inv.title,
          period: inv.period,
          provider: null,
          amount: item.amount,
        });
      } else if (item.sourceKind === 'UTILITY') {
        const util = mockDb.utilityBills.find((u) => u.id === item.sourceId);
        if (!util) throw new AppApiError(404, 'UTILITY_NOT_FOUND', 'Hóa đơn thu hộ không tồn tại.');
        if (item.amount > util.outstanding) {
          throw new AppApiError(400, 'OVERPAYMENT', 'Số tiền thu vượt quá số còn nợ hóa đơn thu hộ.');
        }
        util.paidAmount += item.amount;
        util.outstanding -= item.amount;
        util.status = util.outstanding === 0 ? 'PAID' : 'PARTIAL';
        receiptLines.push({
          id: ++mockDb.nextId,
          sourceKind: 'UTILITY',
          sourceId: util.id,
          description: `Thu hộ ${UTILITY_TYPE_LABELS[util.utilityType].label.toLowerCase()} kỳ ${formatPeriod(util.period)}`,
          period: util.period,
          provider: util.provider,
          amount: item.amount,
        });
      } else if (item.sourceKind === 'DONATION') {
        const camp = mockDb.campaigns.find((c) => c.id === item.sourceId);
        if (!camp) throw new AppApiError(404, 'CAMPAIGN_NOT_FOUND', 'Đợt đóng góp không tồn tại.');
        if (camp.status !== 'ACTIVE') {
          throw new AppApiError(409, 'CAMPAIGN_CLOSED', `Đợt đóng góp "${camp.name}" đã đóng.`);
        }
        receiptLines.push({
          id: ++mockDb.nextId,
          sourceKind: 'DONATION',
          sourceId: camp.id,
          description: camp.name,
          period: null,
          provider: null,
          amount: item.amount,
        });
      }
    }

    const seq = String(++mockDb.receiptSeq).padStart(4, '0');
    const totalAmount = receiptLines.reduce((s, x) => s + x.amount, 0);
    const receipt: ReceiptDetail = {
      id: ++mockDb.nextId,
      receiptNo: `PT-${todayISO().slice(0, 7).replace('-', '')}-${seq}`,
      apartmentId: apt.id,
      apartmentCode: apt.code,
      payerName: payload.payerName,
      paymentMethod: payload.paymentMethod,
      paymentDate: nowISODateTime(),
      ...currentCashier(),
      totalAmount,
      note: payload.note || null,
      allowPublicDisclosure: Boolean(payload.allowPublicDisclosure),
      items: receiptLines,
    };

    mockDb.receipts.unshift(receipt);
    mockDb.idempotencyStore.set(idempotencyKey, { payloadHash, receipt });
    return { receipt, isReplay: false };
  },

  // ==========================================================================
  // Tra cứu & In phiếu thu (C03–C05)
  // ==========================================================================

  // C03 · GET /receipts
  async getReceipts(query: ReceiptListQuery = {}): Promise<Page<ReceiptRow>> {
    await delay();
    let list = [...mockDb.receipts];
    if (query.apartmentId) list = list.filter((r) => r.apartmentId === Number(query.apartmentId));
    if (query.receiptNo) {
      const no = query.receiptNo.toLowerCase();
      list = list.filter((r) => r.receiptNo.toLowerCase().includes(no));
    }
    if (query.cashierId) list = list.filter((r) => r.cashierId === Number(query.cashierId));
    if (query.fromDate) list = list.filter((r) => r.paymentDate.slice(0, 10) >= query.fromDate!);
    if (query.toDate) list = list.filter((r) => r.paymentDate.slice(0, 10) <= query.toDate!);
    return paginate(list, query.page, query.size);
  },

  // C04 · GET /receipts/{id}
  async getReceiptDetail(id: Id): Promise<ReceiptDetail> {
    await delay();
    const rec = mockDb.receipts.find((r) => r.id === id);
    if (!rec) throw new AppApiError(404, 'RECEIPT_NOT_FOUND', 'Không tìm thấy phiếu thu.');
    return { ...rec };
  },

  // C05 · GET /receipts/{id}/pdf
  async getReceiptPdf(id: Id): Promise<Blob> {
    await delay();
    const rec = mockDb.receipts.find((r) => r.id === id);
    if (!rec) throw new AppApiError(404, 'RECEIPT_NOT_FOUND', 'Không tìm thấy phiếu thu.');
    return createMockPdfBlob(`PHIEU THU - ${rec.receiptNo}`, [
      `Can ho: ${rec.apartmentCode}`,
      `Nguoi nop tien: ${rec.payerName}`,
      `Hinh thuc: ${rec.paymentMethod === 'CASH' ? 'Tien mat' : 'Chuyen khoan'}`,
      `Ngay thu: ${formatDateTime(rec.paymentDate)}`,
      `Thu ngan: ${rec.cashierName}`,
      `Cong khai bang tin: ${rec.allowPublicDisclosure ? 'Co' : 'Khong'}`,
      '',
      'CHI TIET CAC KHOAN THU:',
      ...rec.items.map(
        (item, idx) => `${idx + 1}. [${item.sourceKind}] ${item.description} - ${formatVND(item.amount)}`,
      ),
      '',
      `TONG TIEN THU: ${formatVND(rec.totalAmount)}`,
      `Ghi chu: ${rec.note || '(Khong co)'}`,
    ]);
  },
};
