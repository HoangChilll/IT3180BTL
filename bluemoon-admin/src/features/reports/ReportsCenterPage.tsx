import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { collectionsService } from '@/services/collectionsService';
import { billingService } from '@/services/billingService';
import type { ApartmentType, Audience, BalanceStatus, GroupBy } from '@/types/api';
import { BALANCE_STATUS_LABELS } from '@/lib/labels';
import {
  currentYearMonth,
  formatDateTime,
  formatVND,
  todayISO,
  triggerBlobDownload,
} from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';
import { toast } from '@/lib/toast';

type ReportTab = 'collections' | 'balances' | 'donations';

export const ReportsCenterPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>('collections');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfFilename, setPdfFilename] = useState('bao-cao.pdf');

  // TAB 1: C06 Đối chiếu thu phí
  const [fromPeriod, setFromPeriod] = useState('2026-08');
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
  const [campaignId, setCampaignId] = useState<number>(801);
  const [audience, setAudience] = useState<Audience>('internal');

  const { data: campaignsPage } = useQuery({
    queryKey: ['campaigns', 'all-for-reports'],
    queryFn: () => billingService.getCampaigns({ page: 0, size: 50 }),
  });

  useEffect(() => {
    if (campaignsPage?.items.length && !campaignsPage.items.some((c) => c.id === campaignId)) {
      setCampaignId(campaignsPage.items[0].id);
    }
  }, [campaignsPage, campaignId]);

  const c06Query = {
    fromPeriod,
    toPeriod,
    groupBy,
    asOf: c06AsOf || undefined,
    floor: c06Floor ? Number(c06Floor) : undefined,
    apartmentType: c06Type || undefined,
  };

  const { data: collectionReport } = useQuery({
    queryKey: ['reports', 'collections', c06Query],
    queryFn: () => collectionsService.getCollectionReport(c06Query),
    enabled: activeTab === 'collections',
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

  const { data: balanceResult } = useQuery({
    queryKey: ['reports', 'balances', c07Query],
    queryFn: () => collectionsService.getApartmentBalances(c07Query),
    enabled: activeTab === 'balances',
  });

  const { data: donationReport } = useQuery({
    queryKey: ['reports', 'donations', campaignId, audience],
    queryFn: () => collectionsService.getDonationReport({ campaignId, audience }),
    enabled: activeTab === 'donations' && !!campaignId,
  });

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    if (activeTab === 'collections') {
      const blob = await collectionsService.exportCollectionReport(c06Query, format);
      const name = `doi-chieu-thu-phi-${fromPeriod}-${toPeriod}.${format}`;
      if (format === 'pdf') {
        setPdfTitle('Báo cáo đối chiếu thu phí (C06)');
        setPdfFilename(name);
        setPdfBlob(blob);
      } else {
        triggerBlobDownload(blob, name);
        toast.success('Đã xuất tệp Excel', name);
      }
    } else if (activeTab === 'balances') {
      const blob = await collectionsService.exportApartmentBalances(c07Query, format);
      const name = `cong-no-can-ho-${c07Period}.${format}`;
      if (format === 'pdf') {
        setPdfTitle(`Báo cáo công nợ căn hộ kỳ ${c07Period} (C07)`);
        setPdfFilename(name);
        setPdfBlob(blob);
      } else {
        triggerBlobDownload(blob, name);
        toast.success('Đã xuất tệp Excel', name);
      }
    } else {
      const blob = await collectionsService.exportDonationReport({ campaignId, audience }, format);
      const name = `tong-hop-dong-gop-${campaignId}-${audience}.${format}`;
      if (format === 'pdf') {
        setPdfTitle(`Tổng hợp đóng góp (${audience === 'bulletin' ? 'Bảng tin' : 'Nội bộ'})`);
        setPdfFilename(name);
        setPdfBlob(blob);
      } else {
        triggerBlobDownload(blob, name);
        toast.success('Đã xuất tệp Excel', name);
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Trung tâm Báo cáo Tài chính (C06–C08)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Đối chiếu công nợ hóa đơn, dòng tiền thực thu và tổng hợp đóng góp tự nguyện (hỗ trợ xuất Excel & PDF)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => handleExport('xlsx')} className="bm-btn-secondary">
            <Download className="h-4 w-4 text-emerald-700" />
            Xuất Excel (.xlsx)
          </button>
          <button type="button" onClick={() => handleExport('pdf')} className="bm-btn-primary">
            <FileText className="h-4 w-4" />
            Xem / Xuất PDF
          </button>
        </div>
      </div>

      {/* 3 Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1">
        {[
          { key: 'collections', label: 'Tab 1 · Đối chiếu thu phí (C06)' },
          { key: 'balances', label: 'Tab 2 · Công nợ theo căn hộ (C07)' },
          { key: 'donations', label: 'Tab 3 · Tổng hợp đóng góp (C08)' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as ReportTab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition ${
              activeTab === t.key
                ? 'border-indigo-700 text-indigo-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: C06 Đối chiếu thu phí */}
      {activeTab === 'collections' && (
        <div className="space-y-5">
          <div className="bm-card p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="bm-label">Từ kỳ</label>
              <input type="month" value={fromPeriod} onChange={(e) => setFromPeriod(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Đến kỳ</label>
              <input type="month" value={toPeriod} onChange={(e) => setToPeriod(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Nhóm theo</label>
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)} className="bm-select">
                <option value="month">Theo tháng (month)</option>
                <option value="quarter">Theo quý (quarter)</option>
              </select>
            </div>
            <div>
              <label className="bm-label">Ngày chốt (asOf)</label>
              <input type="date" value={c06AsOf} onChange={(e) => setC06AsOf(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Tầng</label>
              <input type="number" min={1} max={30} value={c06Floor} onChange={(e) => setC06Floor(e.target.value)} placeholder="Tất cả" className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Loại căn</label>
              <select value={c06Type} onChange={(e) => setC06Type(e.target.value as ApartmentType | '')} className="bm-select">
                <option value="">Tất cả</option>
                <option value="1PN">1PN</option>
                <option value="2PN">2PN</option>
                <option value="3PN">3PN</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>
          </div>

          <div className="bm-card p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Biểu đồ Đối chiếu Phải thu & Dòng tiền Thực thu
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={collectionReport?.rows ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}tr`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatVND(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="billed" name="Phải thu hóa đơn" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="allocatedToInvoices" name="Đã phân bổ" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cashTotal" name="Tổng dòng tiền thực thu" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bm-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className="bm-th border-r border-slate-200">Kỳ</th>
                    <th colSpan={4} className="bm-th text-center bg-indigo-50/70 text-indigo-900 border-r border-slate-200">
                      Đối chiếu hóa đơn phí
                    </th>
                    <th colSpan={4} className="bm-th text-center bg-emerald-50/70 text-emerald-900">
                      Thực thu dòng tiền theo ngày phiếu thu
                    </th>
                  </tr>
                  <tr>
                    <th className="bm-th text-right">Phải thu</th>
                    <th className="bm-th text-right">Đã phân bổ</th>
                    <th className="bm-th text-right">Còn nợ</th>
                    <th className="bm-th text-right border-r border-slate-200">Tỷ lệ %</th>
                    <th className="bm-th text-right">Thu Phí</th>
                    <th className="bm-th text-right">Thu Tiện ích</th>
                    <th className="bm-th text-right">Thu Đóng góp</th>
                    <th className="bm-th text-right">Tổng thực thu</th>
                  </tr>
                </thead>
                <tbody>
                  {(collectionReport?.rows ?? []).map((r) => (
                    <tr key={r.bucket} className="hover:bg-slate-50/70">
                      <td className="bm-td font-semibold text-slate-900 border-r border-slate-100">{r.bucket}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.billed)}</td>
                      <td className="bm-td text-right tabular-nums text-emerald-700">{formatVND(r.allocatedToInvoices)}</td>
                      <td className="bm-td text-right tabular-nums text-rose-700">{formatVND(r.outstanding)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold border-r border-slate-100">
                        {r.collectionPercent !== null ? `${r.collectionPercent}%` : '—'}
                      </td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.cashFees)}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.cashUtilities)}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.cashDonations)}</td>
                      <td className="bm-td text-right tabular-nums font-bold text-indigo-900">
                        {formatVND(r.cashTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: C07 Công nợ theo căn hộ */}
      {activeTab === 'balances' && (
        <div className="space-y-4">
          <div className="bm-card p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="bm-label">Kỳ (YearMonth)</label>
              <input type="month" value={c07Period} onChange={(e) => { setC07Period(e.target.value); setC07Page(0); }} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Ngày chốt (asOf)</label>
              <input type="date" value={c07AsOf} onChange={(e) => { setC07AsOf(e.target.value); setC07Page(0); }} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Tầng</label>
              <input type="number" min={1} max={30} value={c07Floor} onChange={(e) => { setC07Floor(e.target.value); setC07Page(0); }} placeholder="Tất cả" className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Loại căn</label>
              <select value={c07Type} onChange={(e) => { setC07Type(e.target.value as ApartmentType | ''); setC07Page(0); }} className="bm-select">
                <option value="">Tất cả</option>
                <option value="1PN">1PN</option>
                <option value="2PN">2PN</option>
                <option value="3PN">3PN</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>
            <div>
              <label className="bm-label">Trạng thái công nợ</label>
              <select value={c07Status} onChange={(e) => { setC07Status(e.target.value as BalanceStatus | ''); setC07Page(0); }} className="bm-select">
                <option value="">Tất cả</option>
                <option value="UNPAID">Chưa nộp (UNPAID)</option>
                <option value="PARTIAL">Còn thiếu (PARTIAL)</option>
                <option value="PAID">Đã đủ (PAID)</option>
                <option value="NOT_BILLED">Chưa lập hóa đơn (NOT_BILLED)</option>
              </select>
            </div>
          </div>

          {/* 3 thẻ tổng toàn bộ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bm-card p-4">
              <div className="text-xs text-slate-500">Tổng phải thu toàn bộ (totalBilled)</div>
              <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {formatVND(balanceResult?.totalBilled ?? 0)}
              </div>
            </div>
            <div className="bm-card p-4">
              <div className="text-xs text-slate-500">Tổng đã nộp toàn bộ (totalPaid)</div>
              <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                {formatVND(balanceResult?.totalPaid ?? 0)}
              </div>
            </div>
            <div className="bm-card p-4">
              <div className="text-xs text-slate-500">Tổng còn nợ toàn bộ (totalOutstanding)</div>
              <div className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                {formatVND(balanceResult?.totalOutstanding ?? 0)}
              </div>
            </div>
          </div>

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
                  {(balanceResult?.rows.items ?? []).map((r) => (
                    <tr key={r.apartmentId} className="hover:bg-slate-50/70">
                      <td className="bm-td font-semibold text-indigo-800">{r.apartmentCode}</td>
                      <td className="bm-td tabular-nums">Tầng {r.floor}</td>
                      <td className="bm-td">{r.apartmentType}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(r.billed)}</td>
                      <td className="bm-td text-right tabular-nums text-emerald-700">{formatVND(r.paidAmount)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold text-rose-700">
                        {formatVND(r.outstanding)}
                      </td>
                      <td className="bm-td">
                        <Badge meta={BALANCE_STATUS_LABELS[r.status]} />
                      </td>
                    </tr>
                  ))}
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
          <div className="bm-card p-4 flex flex-wrap items-end justify-between gap-4">
            <div className="flex-1 min-w-[260px]">
              <label className="bm-label">Chọn đợt đóng góp</label>
              <select
                value={campaignId}
                onChange={(e) => setCampaignId(Number(e.target.value))}
                className="bm-select"
              >
                {(campaignsPage?.items ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="bm-label">Chế độ xem (audience)</label>
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setAudience('internal')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                    audience === 'internal' ? 'bg-white text-indigo-800 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Nội bộ (internal)
                </button>
                <button
                  type="button"
                  onClick={() => setAudience('bulletin')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                    audience === 'bulletin' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Bảng tin công khai (bulletin)
                </button>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">
                Tổng tiền ({audience === 'bulletin' ? 'chỉ khoản đồng ý công khai' : 'toàn bộ'})
              </div>
              <div className="text-xl font-bold text-emerald-700 tabular-nums">
                {formatVND(donationReport?.totalAmount ?? 0)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Bảng con 1: Chi tiết từng lượt đóng (entries) */}
            <div className="bm-card overflow-hidden lg:col-span-2">
              <div className="px-4 py-3 border-b border-slate-100 font-semibold text-sm text-slate-900">
                Chi tiết từng lượt đóng góp ({donationReport?.entries.length ?? 0} lượt)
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
                    <tr>
                      <td colSpan={4} className="bm-td text-center py-6 text-slate-400">
                        Chưa có lượt đóng góp nào hiển thị ở chế độ này.
                      </td>
                    </tr>
                  ) : (
                    donationReport.entries.map((e, idx) => (
                      <tr key={idx}>
                        <td className="bm-td font-semibold text-indigo-800">{e.apartmentCode}</td>
                        <td className="bm-td">{e.payerName}</td>
                        <td className="bm-td tabular-nums text-xs">{formatDateTime(e.paymentDate)}</td>
                        <td className="bm-td text-right tabular-nums font-semibold text-emerald-700">
                          {formatVND(e.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bảng con 2: Tổng theo căn hộ (byApartment) */}
            <div className="bm-card overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 font-semibold text-sm text-slate-900">
                Tổng hợp theo căn hộ ({donationReport?.byApartment.length ?? 0} căn)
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
                    <tr>
                      <td colSpan={2} className="bm-td text-center py-6 text-slate-400">
                        Chưa có dữ liệu.
                      </td>
                    </tr>
                  ) : (
                    donationReport.byApartment.map((a) => (
                      <tr key={a.apartmentCode}>
                        <td className="bm-td font-semibold text-slate-900">{a.apartmentCode}</td>
                        <td className="bm-td text-right tabular-nums font-bold text-emerald-700">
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
