import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BilledChart } from '@/features/report/BilledChart';
import { billingApi } from '@/features/billing/api';
import { reportsApi } from '@/features/report/api';
import type { Audience, BalanceStatus, GroupBy } from '@/features/report/types';
import type { ApartmentType } from '@/features/residency/types';
import { BALANCE_STATUS_LABELS, CAMPAIGN_STATUS_LABELS } from '@/lib/labels';
import { currentYearMonth, formatDateTime, formatPeriod, formatVND, monthsBefore, todayISO, triggerBlobDownload } from '@/lib/format';
import { fetchAllPages } from '@/lib/fetchAllPages';
import { Badge } from '@/components/ui/Badge';
import { TableStatus } from '@/components/ui/TableStatus';
import { Pagination } from '@/components/ui/Pagination';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';
import { Field } from '@/components/ui/Field';
import { Figures } from '@/components/ui/Figures';
import { Segmented, Tabs } from '@/components/ui/Tabs';
import { toast } from '@/lib/toast';
import { runReported } from '@/lib/withMock';

const formatPercent = (value: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value);

type ReportTab = 'collections' | 'balances' | 'donations';

export const ReportsCenterPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>('collections');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfFilename, setPdfFilename] = useState('bao-cao.pdf');

  // TAB 1: C06 Đối chiếu thu phí
  const [fromPeriod, setFromPeriod] = useState(() => monthsBefore(currentYearMonth(), 4));
  const [toPeriod, setToPeriod] = useState(currentYearMonth());
  const [groupBy, setGroupBy] = useState<GroupBy>('month');
  const [c06AsOf, setC06AsOf] = useState(todayISO());
  const [c06Floor, setC06Floor] = useState('');
  const [c06Type, setC06Type] = useState<ApartmentType | ''>('');

  // TAB 2: C07 Công nợ theo căn hộ
  const [c07Period, setC07Period] = useState(currentYearMonth());
  const [c07AsOf, setC07AsOf] = useState(todayISO());
  const [c07Floor, setC07Floor] = useState('');
  const [c07Type, setC07Type] = useState<ApartmentType | ''>('');
  const [c07Status, setC07Status] = useState<BalanceStatus | ''>('');
  const [c07Page, setC07Page] = useState(0);
  const [c07Size, setC07Size] = useState(20);

  // TAB 3: C08 Tổng hợp đóng góp
  const [campaignId, setCampaignId] = useState(0);
  const [audience, setAudience] = useState<Audience>('internal');

  const { data: campaigns = [] } = useQuery({
    queryKey: ['campaigns', 'all-for-reports'],
    queryFn: () => fetchAllPages((page, size) => billingApi.getCampaigns({ page, size })),
  });

  useEffect(() => {
    if (campaigns.length && !campaigns.some((c) => c.id === campaignId)) {
      setCampaignId(campaigns[0].id);
    }
  }, [campaigns, campaignId]);

  const c06Query = {
    fromPeriod,
    toPeriod,
    groupBy,
    asOf: c06AsOf || undefined,
    floor: c06Floor ? Number(c06Floor) : undefined,
    apartmentType: c06Type || undefined,
  };

  const c06Invalid = !fromPeriod || !toPeriod || fromPeriod > toPeriod;

  const { data: collectionReport, isLoading: c06Loading, isError: c06Error, refetch: c06Refetch } = useQuery({
    queryKey: ['reports', 'collections', c06Query],
    queryFn: () => reportsApi.getCollectionReport(c06Query),
    enabled: activeTab === 'collections' && !c06Invalid,
  });

  const c07Query = {
    period: c07Period,
    asOf: c07AsOf || undefined,
    floor: c07Floor ? Number(c07Floor) : undefined,
    apartmentType: c07Type || undefined,
    status: c07Status || undefined,
    page: c07Page,
    size: c07Size,
  };

  const { data: balanceResult, isLoading: c07Loading, isError: c07Error, refetch: c07Refetch } = useQuery({
    queryKey: ['reports', 'balances', c07Query],
    queryFn: () => reportsApi.getApartmentBalances(c07Query),
    enabled: activeTab === 'balances' && !!c07Period,
  });

  const { data: donationReport, isLoading: c08Loading, isError: c08Error, refetch: c08Refetch } = useQuery({
    queryKey: ['reports', 'donations', campaignId, audience],
    queryFn: () => reportsApi.getDonationReport({ campaignId, audience }),
    enabled: activeTab === 'donations' && !!campaignId,
  });

  const [exporting, setExporting] = useState<'xlsx' | 'pdf' | null>(null);
  const cannotExport =
    exporting !== null ||
    (activeTab === 'collections' && c06Invalid) ||
    (activeTab === 'balances' && !c07Period) ||
    (activeTab === 'donations' && !campaignId);

  const fetchExport = async (format: 'xlsx' | 'pdf'): Promise<{ blob: Blob; title: string; name: string }> => {
    if (activeTab === 'collections') {
      return {
        blob: await reportsApi.exportCollectionReport(c06Query, format),
        title: 'Báo cáo thu phí',
        name: `bao-cao-thu-phi-${fromPeriod}-${toPeriod}.${format}`,
      };
    }
    if (activeTab === 'balances') {
      return {
        blob: await reportsApi.exportApartmentBalances(c07Query, format),
        title: `Công nợ căn hộ kỳ ${formatPeriod(c07Period)}`,
        name: `cong-no-can-ho-${c07Period}.${format}`,
      };
    }
    return {
      blob: await reportsApi.exportDonationReport({ campaignId, audience }, format),
      title: audience === 'bulletin' ? 'Danh sách đóng góp trên bảng tin' : 'Danh sách đóng góp',
      name: `dong-gop-${campaignId}-${audience}.${format}`,
    };
  };

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    setExporting(format);
    await runReported(async () => {
      const { blob, title, name } = await fetchExport(format);
      if (format === 'pdf') {
        setPdfTitle(title);
        setPdfFilename(name);
        setPdfBlob(blob);
      } else {
        triggerBlobDownload(blob, name);
        toast.success('Đã xuất báo cáo', title);
      }
    });
    setExporting(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Báo cáo tài chính</h1>
          <p className="bm-page-subtitle">Tiền thu theo kỳ, công nợ từng căn và đóng góp tự nguyện, tính đến ngày chốt.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" disabled={cannotExport} onClick={() => handleExport('xlsx')} className="bm-btn-secondary">
            {exporting === 'xlsx' ? 'Đang xuất' : 'Xuất Excel'}
          </button>
          <button type="button" disabled={cannotExport} onClick={() => handleExport('pdf')} className="bm-btn-secondary">
            {exporting === 'pdf' ? 'Đang xuất' : 'Xuất PDF'}
          </button>
        </div>
      </div>

      <Tabs
        tabs={[
          { key: 'collections', label: 'Thu phí theo kỳ' },
          { key: 'balances', label: 'Công nợ theo căn hộ' },
          { key: 'donations', label: 'Đóng góp' },
        ]}
        active={activeTab}
        onChange={setActiveTab}
      />

      {/* TAB 1: C06 Đối chiếu thu phí */}
      {activeTab === 'collections' && (
        <div className="space-y-5">
          <div className="bm-filters grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Field label="Từ kỳ">
              <input type="month" value={fromPeriod} onChange={(e) => setFromPeriod(e.target.value)} className="bm-input" />
            </Field>
            <Field label="Đến kỳ">
              <input type="month" value={toPeriod} onChange={(e) => setToPeriod(e.target.value)} className="bm-input" />
            </Field>
            <Field label="Nhóm theo">
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)} className="bm-select">
                <option value="month">Theo tháng</option>
                <option value="quarter">Theo quý</option>
              </select>
            </Field>
            <Field label="Ngày chốt">
              <input type="date" value={c06AsOf} onChange={(e) => setC06AsOf(e.target.value)} className="bm-input" />
            </Field>
            <Field label="Tầng">
              <input type="number" min={1} max={30} value={c06Floor} onChange={(e) => setC06Floor(e.target.value)} placeholder="Tất cả" className="bm-input" />
            </Field>
            <Field label="Loại căn">
              <select value={c06Type} onChange={(e) => setC06Type(e.target.value as ApartmentType | '')} className="bm-select">
                <option value="">Tất cả</option>
                <option value="1PN">1PN</option>
                <option value="2PN">2PN</option>
                <option value="3PN">3PN</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </Field>
          </div>

          {c06Invalid && <p className="text-ink-700">Kỳ bắt đầu phải trước hoặc bằng kỳ kết thúc.</p>}

          <section>
            <h2 className="bm-section-title mb-3">Phải thu và đã thu trên hóa đơn phí</h2>
            <BilledChart rows={collectionReport?.rows ?? []} />
          </section>

          <div className="bm-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className="bm-th border-r border-ink-200">Kỳ</th>
                    <th colSpan={4} className="bm-th border-r border-ink-200">
                      Hóa đơn phí của kỳ
                    </th>
                    <th colSpan={4} className="bm-th ">
                      Tiền thực nhận theo ngày lập phiếu
                    </th>
                  </tr>
                  <tr>
                    <th className="bm-th text-right">Phải thu</th>
                    <th className="bm-th text-right">Đã thu</th>
                    <th className="bm-th text-right">Còn nợ</th>
                    <th className="bm-th text-right border-r border-ink-200">Tỷ lệ thu</th>
                    <th className="bm-th text-right">Phí</th>
                    <th className="bm-th text-right">Thu hộ</th>
                    <th className="bm-th text-right">Đóng góp</th>
                    <th className="bm-th text-right">Tổng nhận</th>
                  </tr>
                </thead>
                <tbody>
                  {!collectionReport?.rows?.length ? (
                    <TableStatus colSpan={9} loading={c06Loading} error={c06Error} empty="Không có số liệu trong khoảng kỳ này." onRetry={c06Refetch} />
                  ) : (
                    collectionReport.rows.map((r) => (
                    <tr key={r.bucket}>
                      <td className="bm-td font-semibold text-ink-900 border-r border-ink-100">{formatPeriod(r.bucket)}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.billed)}</td>
                      <td className="bm-td text-right tabular-nums text-ink-700">{formatVND(r.allocatedToInvoices)}</td>
                      <td className="bm-td text-right tabular-nums text-ink-700">{formatVND(r.outstanding)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold border-r border-ink-100">
                        {r.collectionPercent !== null ? `${formatPercent(r.collectionPercent)}%` : '—'}
                      </td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.cashFees)}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.cashUtilities)}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.cashDonations)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold">
                        {formatVND(r.cashTotal)}
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: C07 Công nợ theo căn hộ */}
      {activeTab === 'balances' && (
        <div className="space-y-4">
          <div className="bm-filters grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Field label="Kỳ">
              <input type="month" value={c07Period} onChange={(e) => { setC07Period(e.target.value); setC07Page(0); }} className="bm-input" />
            </Field>
            <Field label="Ngày chốt">
              <input type="date" value={c07AsOf} onChange={(e) => { setC07AsOf(e.target.value); setC07Page(0); }} className="bm-input" />
            </Field>
            <Field label="Tầng">
              <input type="number" min={1} max={30} value={c07Floor} onChange={(e) => { setC07Floor(e.target.value); setC07Page(0); }} placeholder="Tất cả" className="bm-input" />
            </Field>
            <Field label="Loại căn">
              <select value={c07Type} onChange={(e) => { setC07Type(e.target.value as ApartmentType | ''); setC07Page(0); }} className="bm-select">
                <option value="">Tất cả</option>
                <option value="1PN">1PN</option>
                <option value="2PN">2PN</option>
                <option value="3PN">3PN</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </Field>
            <Field label="Trạng thái công nợ">
              <select value={c07Status} onChange={(e) => { setC07Status(e.target.value as BalanceStatus | ''); setC07Page(0); }} className="bm-select">
                <option value="">Tất cả</option>
                <option value="UNPAID">Chưa nộp</option>
                <option value="PARTIAL">Còn thiếu</option>
                <option value="PAID">Đã đủ</option>
                <option value="NOT_BILLED">Chưa lập hóa đơn</option>
              </select>
            </Field>
          </div>

          {balanceResult && (
            <Figures
              items={[
                { label: 'Phải thu', value: formatVND(balanceResult.totalBilled) },
                { label: 'Đã nộp', value: formatVND(balanceResult.totalPaid) },
                {
                  label: 'Còn nợ',
                  value: formatVND(balanceResult.totalOutstanding),
                  className: balanceResult.totalOutstanding > 0 ? 'text-bad-700' : 'text-ink-900',
                },
              ]}
            />
          )}


          <div className="bm-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Mã căn</th>
                    <th className="bm-th">Tầng</th>
                    <th className="bm-th">Loại căn</th>
                    <th className="bm-th text-right">Phải thu</th>
                    <th className="bm-th text-right">Đã nộp</th>
                    <th className="bm-th text-right">Còn nợ</th>
                    <th className="bm-th">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {!balanceResult?.rows.items?.length ? (
                    <TableStatus colSpan={7} loading={c07Loading} error={c07Error} empty="Không có căn hộ nào khớp bộ lọc." onRetry={c07Refetch} />
                  ) : (
                    balanceResult.rows.items.map((r) => (
                    <tr key={r.apartmentId}>
                      <td className="bm-td font-semibold text-ink-900">{r.apartmentCode}</td>
                      <td className="bm-td tabular-nums">Tầng {r.floor}</td>
                      <td className="bm-td">{r.apartmentType}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.billed)}</td>
                      <td className="bm-td text-right tabular-nums text-ink-700">{formatVND(r.paidAmount)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold">
                        {formatVND(r.outstanding)}
                      </td>
                      <td className="bm-td">
                        <Badge meta={BALANCE_STATUS_LABELS[r.status]} />
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            </div>
            {balanceResult?.rows && (
              <Pagination
                page={balanceResult.rows.page}
                size={balanceResult.rows.size}
                totalElements={balanceResult.rows.totalElements}
                totalPages={balanceResult.rows.totalPages}
                onPageChange={setC07Page}
                onSizeChange={(s) => {
                  setC07Size(s);
                  setC07Page(0);
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 3: C08 Tổng hợp đóng góp */}
      {activeTab === 'donations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Đợt đóng góp" className="min-w-[260px] flex-1">
              <select value={campaignId} onChange={(e) => setCampaignId(Number(e.target.value))} className="bm-select">
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({CAMPAIGN_STATUS_LABELS[c.status].label.toLowerCase()})
                  </option>
                ))}
              </select>
            </Field>
            <Segmented
              tabs={[
                { key: 'internal', label: 'Toàn bộ, nội bộ' },
                { key: 'bulletin', label: 'Bản dán bảng tin' },
              ]}
              active={audience}
              onChange={setAudience}
            />
          </div>
          {donationReport && (
            <p className="text-ink-600">
              Tổng cộng <strong className="font-semibold tabular-nums text-ink-900">{formatVND(donationReport.totalAmount)}</strong>
              {audience === 'bulletin' && ', chỉ tính các khoản người nộp đồng ý nêu tên'}.
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Bảng con 1: Chi tiết từng lượt đóng (entries) */}
            <div className="bm-card overflow-x-auto lg:col-span-2">
              <div className="px-4 py-3 border-b border-ink-100 font-semibold text-sm text-ink-900">
                Từng lượt đóng góp
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Căn hộ</th>
                    <th className="bm-th">Người đóng góp</th>
                    <th className="bm-th">Ngày giờ đóng</th>
                    <th className="bm-th text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {!donationReport?.entries.length ? (
                    <TableStatus colSpan={4} loading={c08Loading} error={c08Error} empty="Chưa có lượt đóng góp nào." onRetry={c08Refetch} />
                  ) : (
                    donationReport.entries.map((e, idx) => (
                      <tr key={idx}>
                        <td className="bm-td font-semibold text-ink-900">{e.apartmentCode}</td>
                        <td className="bm-td">{e.payerName}</td>
                        <td className="bm-td tabular-nums">{formatDateTime(e.paymentDate)}</td>
                        <td className="bm-td text-right tabular-nums font-semibold">
                          {formatVND(e.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bảng con 2: Tổng theo căn hộ (byApartment) */}
            <div className="bm-card overflow-x-auto">
              <div className="px-4 py-3 border-b border-ink-100 font-semibold text-sm text-ink-900">
                Tổng theo căn hộ
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Mã căn</th>
                    <th className="bm-th text-right">Tổng đóng góp</th>
                  </tr>
                </thead>
                <tbody>
                  {!donationReport?.byApartment.length ? (
                    <TableStatus colSpan={2} loading={c08Loading} error={c08Error} empty="Chưa có căn nào." onRetry={c08Refetch} />
                  ) : (
                    donationReport.byApartment.map((a) => (
                      <tr key={a.apartmentCode}>
                        <td className="bm-td font-semibold text-ink-900">{a.apartmentCode}</td>
                        <td className="bm-td text-right tabular-nums font-semibold">
                          {formatVND(a.totalAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <PdfPreviewModal
        open={!!pdfBlob}
        onClose={() => setPdfBlob(null)}
        title={pdfTitle}
        filename={pdfFilename}
        blob={pdfBlob}
      />
    </div>
  );
};
