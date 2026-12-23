import { apiClient, AppApiError, fetchBinaryBlob, isMockEnabled } from '@/lib/axios';
import { formatDateTime, formatVND, todayISO } from '@/lib/format';
import { createMockExcelBlob, createMockPdfBlob } from '@/mock/files';
import { mockDb, paginate } from '@/mock/db';
import type {
  BalanceReportQuery,
  BalanceResult,
  BalanceRow,
  BalanceStatus,
  CollectionBucket,
  CollectionReport,
  CollectionReportQuery,
  DonationReport,
  DonationReportQuery,
  DonorApartment,
  DonorRow,
} from '@/types/api';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export const collectionsService = {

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
