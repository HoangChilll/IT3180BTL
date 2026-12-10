import { apiClient, AppApiError, fetchBinaryBlob, isMockEnabled } from '@/lib/axios';
import { formatDateTime, formatVND, nowISODateTime, todayISO } from '@/lib/format';
import { createMockExcelBlob, createMockPdfBlob } from '@/services/mock/blobHelper';
import { mockDb, paginate } from '@/services/mock/db';
import type {
  BalanceReportQuery,
  BalanceResult,
  BalanceRow,
  BalanceStatus,
  CollectionBucket,
  CollectionReport,
  CollectionReportQuery,
  CreateReceipt,
  DebtLine,
  DebtQuery,
  DebtSummary,
  DonationReport,
  DonationReportQuery,
  DonorApartment,
  DonorRow,
  Id,
  Page,
  ReceiptDetail,
  ReceiptLine,
  ReceiptListQuery,
  ReceiptRow,
} from '@/types/api';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export const collectionsService = {
  // ==========================================================================
  // Tra nợ & Thu tiền (C01–C02)
  // ==========================================================================

  // C01 · GET /debts
  async getDebts(query: DebtQuery): Promise<DebtSummary> {
    if (isMockEnabled()) {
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
    }

    const { data } = await apiClient.get<DebtSummary>('/debts', { params: query });
    return data;
  },

  // C02 · POST /receipts (bắt buộc Header Idempotency-Key: UUID v4)
  async createReceipt(
    payload: CreateReceipt,
    idempotencyKey: string,
  ): Promise<{ receipt: ReceiptDetail; isReplay: boolean }> {
    if (isMockEnabled()) {
      await delay(250);
      const payloadHash = JSON.stringify(payload);
      const existing = mockDb.idempotencyStore.get(idempotencyKey);
      if (existing) {
        if (existing.payloadHash !== payloadHash) {
          throw new AppApiError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'Mã giao dịch (Idempotency-Key) đã được dùng cho một nội dung thu khác. Vui lòng tạo giao dịch mới.',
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
            description: `Thu hộ ${util.utilityType} kỳ ${util.period}`,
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
        cashierId: 2,
        cashierName: 'Trần Thị Thu Hà',
        totalAmount,
        note: payload.note || null,
        allowPublicDisclosure: Boolean(payload.allowPublicDisclosure),
        items: receiptLines,
      };

      mockDb.receipts.unshift(receipt);
      mockDb.idempotencyStore.set(idempotencyKey, { payloadHash, receipt });
      return { receipt, isReplay: false };
    }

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
    if (isMockEnabled()) {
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
    }
    const { data } = await apiClient.get<Page<ReceiptRow>>('/receipts', { params: query });
    return data;
  },

  // C04 · GET /receipts/{id}
  async getReceiptDetail(id: Id): Promise<ReceiptDetail> {
    if (isMockEnabled()) {
      await delay();
      const rec = mockDb.receipts.find((r) => r.id === id);
      if (!rec) throw new AppApiError(404, 'RECEIPT_NOT_FOUND', 'Không tìm thấy phiếu thu.');
      return { ...rec };
    }
    const { data } = await apiClient.get<ReceiptDetail>(`/receipts/${id}`);
    return data;
  },

  // C05 · GET /receipts/{id}/pdf
  async getReceiptPdf(id: Id): Promise<Blob> {
    if (isMockEnabled()) {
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
    }
    return fetchBinaryBlob(`/receipts/${id}/pdf`);
  },

  // ==========================================================================
  // Trung tâm Báo cáo (C06–C08)
  // ==========================================================================

  // C06 · GET /reports/collections
  async getCollectionReport(query: CollectionReportQuery): Promise<CollectionReport> {
    if (isMockEnabled()) {
      await delay();
      const groupBy = query.groupBy || 'month';
      const asOf = query.asOf || todayISO();

      // Dữ liệu đối chiếu theo tháng mẫu + tháng hiện tại tính động từ mockDb
      const decBilled = mockDb.invoices
        .filter((i) => i.period === '2026-12')
        .reduce((s, i) => s + i.amount, 0);
      const decPaid = mockDb.invoices
        .filter((i) => i.period === '2026-12')
        .reduce((s, i) => s + i.paidAmount, 0);
      const decOut = Math.max(0, decBilled - decPaid);

      const decCashFees = mockDb.receipts
        .flatMap((r) => r.items)
        .filter((i) => i.sourceKind === 'INVOICE')
        .reduce((s, i) => s + i.amount, 0);
      const decCashUtil = mockDb.receipts
        .flatMap((r) => r.items)
        .filter((i) => i.sourceKind === 'UTILITY')
        .reduce((s, i) => s + i.amount, 0);
      const decCashDon = mockDb.receipts
        .flatMap((r) => r.items)
        .filter((i) => i.sourceKind === 'DONATION')
        .reduce((s, i) => s + i.amount, 0);

      const monthlyRows: CollectionBucket[] = [
        {
          bucket: '2026-08',
          billed: 7200000,
          allocatedToInvoices: 7200000,
          outstanding: 0,
          collectionPercent: 100,
          cashFees: 7200000,
          cashUtilities: 4100000,
          cashDonations: 0,
          cashTotal: 11300000,
        },
        {
          bucket: '2026-09',
          billed: 7350000,
          allocatedToInvoices: 7100000,
          outstanding: 250000,
          collectionPercent: 96.6,
          cashFees: 7100000,
          cashUtilities: 4350000,
          cashDonations: 2500000,
          cashTotal: 13950000,
        },
        {
          bucket: '2026-10',
          billed: 7450000,
          allocatedToInvoices: 7050000,
          outstanding: 400000,
          collectionPercent: 94.6,
          cashFees: 7300000,
          cashUtilities: 4200000,
          cashDonations: 1800000,
          cashTotal: 13300000,
        },
        {
          bucket: '2026-11',
          billed: 7550000,
          allocatedToInvoices: 6800000,
          outstanding: 750000,
          collectionPercent: 90.1,
          cashFees: 6900000,
          cashUtilities: 4600000,
          cashDonations: 1200000,
          cashTotal: 12700000,
        },
        {
          bucket: '2026-12',
          billed: decBilled,
          allocatedToInvoices: decPaid,
          outstanding: decOut,
          collectionPercent: decBilled > 0 ? Number(((decPaid / decBilled) * 100).toFixed(1)) : null,
          cashFees: decCashFees,
          cashUtilities: decCashUtil,
          cashDonations: decCashDon,
          cashTotal: decCashFees + decCashUtil + decCashDon,
        },
      ];

      let rows = monthlyRows.filter(
        (r) => r.bucket >= query.fromPeriod && r.bucket <= query.toPeriod,
      );

      if (groupBy === 'quarter') {
        const qMap = new Map<string, CollectionBucket>();
        rows.forEach((r) => {
          const [y, m] = r.bucket.split('-').map(Number);
          const qKey = `${y}-Q${Math.ceil(m / 3)}`;
          const prev = qMap.get(qKey);
          if (!prev) {
            qMap.set(qKey, { ...r, bucket: qKey });
          } else {
            prev.billed += r.billed;
            prev.allocatedToInvoices += r.allocatedToInvoices;
            prev.outstanding += r.outstanding;
            prev.cashFees += r.cashFees;
            prev.cashUtilities += r.cashUtilities;
            prev.cashDonations += r.cashDonations;
            prev.cashTotal += r.cashTotal;
            prev.collectionPercent =
              prev.billed > 0
                ? Number(((prev.allocatedToInvoices / prev.billed) * 100).toFixed(1))
                : null;
          }
        });
        rows = Array.from(qMap.values());
      }

      return { fromPeriod: query.fromPeriod, toPeriod: query.toPeriod, groupBy, asOf, rows };
    }

    const { data } = await apiClient.get<CollectionReport>('/reports/collections', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  async exportCollectionReport(
    query: CollectionReportQuery,
    format: 'xlsx' | 'pdf',
  ): Promise<Blob> {
    if (isMockEnabled()) {
      const report = await this.getCollectionReport(query);
      if (format === 'pdf') {
        return createMockPdfBlob('BAO CAO DOI CHIEU THU PHI', [
          `Tu ky: ${report.fromPeriod} den ${report.toPeriod} | Nhom theo: ${report.groupBy}`,
          `Ngay chot: ${report.asOf}`,
          '',
          ...report.rows.map(
            (r) =>
              `${r.bucket}: Phai thu ${formatVND(r.billed)} | Da phan bo ${formatVND(r.allocatedToInvoices)} | Con no ${formatVND(r.outstanding)} | Thuc thu ${formatVND(r.cashTotal)}`,
          ),
        ]);
      }
      return createMockExcelBlob(
        [
          'Kỳ',
          'Phải thu',
          'Đã phân bổ hóa đơn',
          'Còn nợ',
          'Tỷ lệ thu (%)',
          'Thực thu Phí',
          'Thực thu Tiện ích',
          'Thực thu Đóng góp',
          'Tổng thực thu',
        ],
        report.rows.map((r) => [
          r.bucket,
          r.billed,
          r.allocatedToInvoices,
          r.outstanding,
          r.collectionPercent ?? '',
          r.cashFees,
          r.cashUtilities,
          r.cashDonations,
          r.cashTotal,
        ]),
      );
    }
    return fetchBinaryBlob('/reports/collections', { ...query, format });
  },

  // C07 · GET /reports/apartment-balances
  async getApartmentBalances(query: BalanceReportQuery): Promise<BalanceResult> {
    if (isMockEnabled()) {
      await delay();
      const asOf = query.asOf || todayISO();
      let apts = [...mockDb.apartments];
      if (query.floor) apts = apts.filter((a) => a.floor === Number(query.floor));
      if (query.apartmentType) apts = apts.filter((a) => a.apartmentType === query.apartmentType);

      let allRows: BalanceRow[] = apts.map((apt) => {
        const invs = mockDb.invoices.filter(
          (i) => i.apartmentId === apt.id && i.period === query.period,
        );
        const billed = invs.reduce((s, i) => s + i.amount, 0);
        const paidAmount = invs.reduce((s, i) => s + i.paidAmount, 0);
        const outstanding = invs.reduce((s, i) => s + i.outstanding, 0);
        let status: BalanceStatus = 'NOT_BILLED';
        if (invs.length > 0) {
          if (outstanding === 0) status = 'PAID';
          else if (paidAmount > 0) status = 'PARTIAL';
          else status = 'UNPAID';
        }
        return {
          apartmentId: apt.id,
          apartmentCode: apt.code,
          floor: apt.floor,
          apartmentType: apt.apartmentType,
          billed,
          paidAmount,
          outstanding,
          status,
        };
      });

      if (query.status) allRows = allRows.filter((r) => r.status === query.status);

      const totalBilled = allRows.reduce((s, r) => s + r.billed, 0);
      const totalPaid = allRows.reduce((s, r) => s + r.paidAmount, 0);
      const totalOutstanding = allRows.reduce((s, r) => s + r.outstanding, 0);

      return {
        period: query.period,
        asOf,
        rows: paginate(allRows, query.page, query.size),
        totalBilled,
        totalPaid,
        totalOutstanding,
      };
    }

    const { data } = await apiClient.get<BalanceResult>('/reports/apartment-balances', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  async exportApartmentBalances(
    query: BalanceReportQuery,
    format: 'xlsx' | 'pdf',
  ): Promise<Blob> {
    if (isMockEnabled()) {
      const res = await this.getApartmentBalances({ ...query, page: 0, size: 100 });
      if (format === 'pdf') {
        return createMockPdfBlob(`BAO CAO CONG NO CAN HO - KY ${res.period}`, [
          `Ngay chot: ${res.asOf}`,
          `Tong phai thu: ${formatVND(res.totalBilled)} | Da nop: ${formatVND(res.totalPaid)} | Con no: ${formatVND(res.totalOutstanding)}`,
          '',
          ...res.rows.items.map(
            (r) =>
              `${r.apartmentCode} (T${r.floor} - ${r.apartmentType}): Phai thu ${formatVND(r.billed)} | Da nop ${formatVND(r.paidAmount)} | Con no ${formatVND(r.outstanding)} [${r.status}]`,
          ),
        ]);
      }
      return createMockExcelBlob(
        ['Mã căn', 'Tầng', 'Loại căn', 'Phải thu', 'Đã nộp', 'Còn nợ', 'Trạng thái'],
        res.rows.items.map((r) => [
          r.apartmentCode,
          r.floor,
          r.apartmentType,
          r.billed,
          r.paidAmount,
          r.outstanding,
          r.status,
        ]),
      );
    }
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
    if (isMockEnabled()) {
      await delay();
      const camp = mockDb.campaigns.find((c) => c.id === Number(query.campaignId));
      if (!camp) throw new AppApiError(404, 'CAMPAIGN_NOT_FOUND', 'Không tìm thấy đợt đóng góp.');
      const audience = query.audience || 'internal';

      const entries: DonorRow[] = [];
      mockDb.receipts.forEach((rec) => {
        if (audience === 'bulletin' && !rec.allowPublicDisclosure) return;
        rec.items
          .filter((item) => item.sourceKind === 'DONATION' && item.sourceId === camp.id)
          .forEach((item) => {
            entries.push({
              apartmentCode: rec.apartmentCode,
              payerName: rec.payerName,
              paymentDate: rec.paymentDate,
              amount: item.amount,
            });
          });
      });

      const aptMap = new Map<string, number>();
      entries.forEach((e) => {
        aptMap.set(e.apartmentCode, (aptMap.get(e.apartmentCode) || 0) + e.amount);
      });
      const byApartment: DonorApartment[] = Array.from(aptMap.entries()).map(
        ([apartmentCode, totalAmount]) => ({ apartmentCode, totalAmount }),
      );
      const totalAmount = entries.reduce((s, e) => s + e.amount, 0);

      return {
        campaignId: camp.id,
        campaignName: camp.name,
        audience,
        entries,
        byApartment,
        totalAmount,
      };
    }

    const { data } = await apiClient.get<DonationReport>('/reports/donations', {
      params: { ...query, format: 'json' },
    });
    return data;
  },

  async exportDonationReport(
    query: DonationReportQuery,
    format: 'xlsx' | 'pdf',
  ): Promise<Blob> {
    if (isMockEnabled()) {
      const rep = await this.getDonationReport(query);
      if (format === 'pdf') {
        return createMockPdfBlob(`TONG HOP DONG GOP - ${rep.campaignName}`, [
          `Che do hien thi: ${rep.audience === 'bulletin' ? 'Bang tin cong khai' : 'Noi bo'}`,
          `Tong so tien quyen gop: ${formatVND(rep.totalAmount)}`,
          '',
          'CHI TIET CAC LUOT DONG GOP:',
          ...rep.entries.map(
            (e, i) => `${i + 1}. ${e.apartmentCode} - ${e.payerName} (${formatDateTime(e.paymentDate)}): ${formatVND(e.amount)}`,
          ),
        ]);
      }
      return createMockExcelBlob(
        ['Mã căn hộ', 'Người đóng góp', 'Ngày đóng góp', 'Số tiền'],
        rep.entries.map((e) => [e.apartmentCode, e.payerName, formatDateTime(e.paymentDate), e.amount]),
      );
    }
    return fetchBinaryBlob('/reports/donations', {
      campaignId: query.campaignId,
      audience: query.audience || 'internal',
      format,
    });
  },
};
