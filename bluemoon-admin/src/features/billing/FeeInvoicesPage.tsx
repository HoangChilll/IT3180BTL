import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, FileSpreadsheet, Sparkles } from 'lucide-react';
import { billingService } from '@/services/billingService';
import { residencyService } from '@/services/residencyService';
import type { FeeType, InvoiceDetail, PaymentStatus } from '@/types/api';
import { FEE_TYPE_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/labels';
import { currentYearMonth, formatArea, formatDateTime, formatPeriod, formatVND } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from '@/lib/toast';

export const FeeInvoicesPage: React.FC = () => {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<'list' | 'statement'>('list');

  // List filters (B08)
  const [apartmentId, setApartmentId] = useState('');
  const [period, setPeriod] = useState(currentYearMonth());
  const [feeType, setFeeType] = useState<FeeType | ''>('');
  const [status, setStatus] = useState<PaymentStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  // Generate modal (B07)
  const [genOpen, setGenOpen] = useState(false);
  const [genPeriod, setGenPeriod] = useState(currentYearMonth());

  // Detail modal (B09)
  const [detailInvoice, setDetailInvoice] = useState<InvoiceDetail | null>(null);

  // Statement filters (B10)
  const [stmtAptId, setStmtAptId] = useState<number>(101);
  const [stmtPeriod, setStmtPeriod] = useState(currentYearMonth());

  const { data: apartmentsPage } = useQuery({
    queryKey: ['apartments', 'all'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
  });

  const { data: invoicesPage, isLoading } = useQuery({
    queryKey: ['fee-invoices', { apartmentId, period, feeType, status, page, size }],
    queryFn: () =>
      billingService.getInvoices({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        period: period || undefined,
        feeType: feeType || undefined,
        status: status || undefined,
        page,
        size,
      }),
    enabled: subTab === 'list',
  });

  const { data: statement, isLoading: stmtLoading } = useQuery({
    queryKey: ['fee-statement', stmtAptId, stmtPeriod],
    queryFn: () => billingService.getFeeStatement({ apartmentId: stmtAptId, period: stmtPeriod }),
    enabled: subTab === 'statement' && !!stmtAptId && !!stmtPeriod,
  });

  const generateMutation = useMutation({
    mutationFn: () => billingService.generateInvoices({ period: genPeriod }),
    onSuccess: (res) => {
      toast.success(
        `Đã lập hóa đơn kỳ ${formatPeriod(res.period)}`,
        `Tạo mới: ${res.createdCount} hóa đơn · Đã tồn tại (bỏ qua): ${res.skippedCount} hóa đơn.`,
      );
      qc.invalidateQueries({ queryKey: ['fee-invoices'] });
      qc.invalidateQueries({ queryKey: ['fee-statement'] });
      setGenOpen(false);
    },
  });

  const openDetail = async (id: number) => {
    const detail = await billingService.getInvoiceDetail(id);
    setDetailInvoice(detail);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hóa đơn phí & Bảng kê tháng (B07–B10)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Phát hành hóa đơn định kỳ theo diện tích căn hộ và tra cứu bảng kê công nợ từng tháng
          </p>
        </div>
        <button type="button" onClick={() => setGenOpen(true)} className="bm-btn-primary">
          <Sparkles className="h-4 w-4" />
          Lập hóa đơn theo kỳ (B07)
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setSubTab('list')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            subTab === 'list'
              ? 'border-indigo-700 text-indigo-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Danh sách hóa đơn (B08–B09)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('statement')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
            subTab === 'statement'
              ? 'border-indigo-700 text-indigo-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Bảng kê phí tháng căn hộ (B10)
        </button>
      </div>

      {subTab === 'list' ? (
        <>
          <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={apartmentId}
              onChange={(e) => {
                setApartmentId(e.target.value);
                setPage(0);
              }}
              className="bm-select"
            >
              <option value="">Tất cả căn hộ</option>
              {(apartmentsPage?.items ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code}
                </option>
              ))}
            </select>
            <input
              type="month"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setPage(0);
              }}
              className="bm-input"
            />
            <select
              value={feeType}
              onChange={(e) => {
                setFeeType(e.target.value as FeeType | '');
                setPage(0);
              }}
              className="bm-select"
            >
              <option value="">Tất cả loại phí</option>
              <option value="SERVICE">Phí dịch vụ (SERVICE)</option>
              <option value="MANAGEMENT">Phí quản lý (MANAGEMENT)</option>
              <option value="PARKING">Phí gửi xe (PARKING)</option>
            </select>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as PaymentStatus | '');
                setPage(0);
              }}
              className="bm-select"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="UNPAID">Chưa thanh toán (UNPAID)</option>
              <option value="PARTIAL">Thanh toán một phần (PARTIAL)</option>
              <option value="PAID">Đã thanh toán (PAID)</option>
            </select>
          </div>

          <div className="bm-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Căn hộ</th>
                    <th className="bm-th">Kỳ</th>
                    <th className="bm-th">Loại phí</th>
                    <th className="bm-th">Nội dung hóa đơn</th>
                    <th className="bm-th text-right">Phải nộp</th>
                    <th className="bm-th text-right">Đã nộp</th>
                    <th className="bm-th text-right">Còn nợ</th>
                    <th className="bm-th">Trạng thái</th>
                    <th className="bm-th text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} className="bm-td text-center py-8 text-slate-400">
                        Đang tải hóa đơn...
                      </td>
                    </tr>
                  ) : !invoicesPage?.items.length ? (
                    <tr>
                      <td colSpan={9} className="bm-td text-center py-8 text-slate-400">
                        Không có hóa đơn nào khớp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    invoicesPage.items.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/70">
                        <td className="bm-td font-semibold text-indigo-800">{inv.apartmentCode}</td>
                        <td className="bm-td tabular-nums">{formatPeriod(inv.period)}</td>
                        <td className="bm-td">
                          <Badge meta={FEE_TYPE_LABELS[inv.feeType]} />
                        </td>
                        <td className="bm-td font-medium text-slate-900">{inv.title}</td>
                        <td className="bm-td text-right tabular-nums">{formatVND(inv.amount)}</td>
                        <td className="bm-td text-right tabular-nums text-emerald-700">
                          {formatVND(inv.paidAmount)}
                        </td>
                        <td className="bm-td text-right tabular-nums font-semibold text-rose-700">
                          {formatVND(inv.outstanding)}
                        </td>
                        <td className="bm-td">
                          <Badge meta={PAYMENT_STATUS_LABELS[inv.status]} />
                        </td>
                        <td className="bm-td text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(inv.id)}
                            className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {invoicesPage && (
              <Pagination
                page={invoicesPage.page}
                size={invoicesPage.size}
                totalElements={invoicesPage.totalElements}
                totalPages={invoicesPage.totalPages}
                onPageChange={setPage}
                onSizeChange={(s) => {
                  setSize(s);
                  setPage(0);
                }}
              />
            )}
          </div>
        </>
      ) : (
        /* B10: Bảng kê phí tháng của căn hộ */
        <div className="space-y-4">
          <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <div>
              <label className="bm-label">Chọn căn hộ</label>
              <select
                value={stmtAptId}
                onChange={(e) => setStmtAptId(Number(e.target.value))}
                className="bm-select"
              >
                {(apartmentsPage?.items ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.representativeName ?? 'Trống'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="bm-label">Kỳ bảng kê (YearMonth)</label>
              <input
                type="month"
                value={stmtPeriod}
                onChange={(e) => setStmtPeriod(e.target.value)}
                className="bm-input"
              />
            </div>
          </div>

          {stmtLoading ? (
            <div className="bm-card p-8 text-center text-slate-400">Đang tải bảng kê...</div>
          ) : statement ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bm-card p-4">
                  <div className="text-xs text-slate-500">Tổng phải nộp kỳ {formatPeriod(statement.period)}</div>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {formatVND(statement.totalAmount)}
                  </div>
                </div>
                <div className="bm-card p-4">
                  <div className="text-xs text-slate-500">Đã nộp</div>
                  <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {formatVND(statement.totalPaid)}
                  </div>
                </div>
                <div className="bm-card p-4">
                  <div className="text-xs text-slate-500">Còn nợ</div>
                  <div className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                    {formatVND(statement.totalOutstanding)}
                  </div>
                </div>
              </div>

              <div className="bm-card overflow-hidden">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="bm-th">Loại phí</th>
                      <th className="bm-th">Khoản phí</th>
                      <th className="bm-th text-right">Phải nộp</th>
                      <th className="bm-th text-right">Đã nộp</th>
                      <th className="bm-th text-right">Còn nợ</th>
                      <th className="bm-th">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statement.invoices.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="bm-td text-center py-8 text-slate-400">
                          Căn hộ {statement.apartmentCode} chưa có hóa đơn trong kỳ {formatPeriod(statement.period)}.
                        </td>
                      </tr>
                    ) : (
                      statement.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="bm-td">
                            <Badge meta={FEE_TYPE_LABELS[inv.feeType]} />
                          </td>
                          <td className="bm-td font-medium text-slate-900">{inv.title}</td>
                          <td className="bm-td text-right tabular-nums">{formatVND(inv.amount)}</td>
                          <td className="bm-td text-right tabular-nums text-emerald-700">
                            {formatVND(inv.paidAmount)}
                          </td>
                          <td className="bm-td text-right tabular-nums font-semibold text-rose-700">
                            {formatVND(inv.outstanding)}
                          </td>
                          <td className="bm-td">
                            <Badge meta={PAYMENT_STATUS_LABELS[inv.status]} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Modal Lập hóa đơn theo kỳ (B07) */}
      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Lập hóa đơn phí theo kỳ (B07)"
        subtitle="Hệ thống tự tính theo diện tích căn hộ và đơn giá hiệu lực. Hóa đơn đã tồn tại sẽ được bỏ qua (skippedCount)."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setGenOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={generateMutation.isPending || !genPeriod}
              onClick={() => generateMutation.mutate()}
              className="bm-btn-primary"
            >
              {generateMutation.isPending ? 'Đang lập hóa đơn...' : 'Chạy lập hóa đơn'}
            </button>
          </>
        }
      >
        <div>
          <label className="bm-label">Chọn kỳ hóa đơn (YearMonth) *</label>
          <input
            type="month"
            value={genPeriod}
            onChange={(e) => setGenPeriod(e.target.value)}
            className="bm-input"
          />
        </div>
      </Modal>

      {/* Modal Chi tiết hóa đơn (B09) */}
      <Modal
        open={!!detailInvoice}
        onClose={() => setDetailInvoice(null)}
        title={`Chi tiết hóa đơn · ${detailInvoice?.apartmentCode ?? ''}`}
        subtitle={`${detailInvoice?.title ?? ''} · Lập lúc ${formatDateTime(detailInvoice?.generatedAt)}`}
        size="lg"
        footer={
          <button type="button" onClick={() => setDetailInvoice(null)} className="bm-btn-secondary">
            Đóng
          </button>
        }
      >
        {detailInvoice && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 rounded-xl p-3.5 text-xs">
              <div>
                <div className="text-slate-500">Diện tích chốt lúc lập</div>
                <div className="font-bold text-slate-900 mt-0.5">{formatArea(detailInvoice.areaSnapshot)}</div>
              </div>
              <div>
                <div className="text-slate-500">Tổng phải nộp</div>
                <div className="font-bold text-slate-900 mt-0.5 tabular-nums">{formatVND(detailInvoice.amount)}</div>
              </div>
              <div>
                <div className="text-slate-500">Đã nộp</div>
                <div className="font-bold text-emerald-700 mt-0.5 tabular-nums">{formatVND(detailInvoice.paidAmount)}</div>
              </div>
              <div>
                <div className="text-slate-500">Còn nợ</div>
                <div className="font-bold text-rose-700 mt-0.5 tabular-nums">{formatVND(detailInvoice.outstanding)}</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Diễn giải</th>
                    <th className="bm-th text-right">Số lượng</th>
                    <th className="bm-th">Đơn vị</th>
                    <th className="bm-th text-right">Đơn giá</th>
                    <th className="bm-th text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {detailInvoice.lines.map((line) => (
                    <tr key={line.id}>
                      <td className="bm-td font-medium text-slate-800">{line.description}</td>
                      <td className="bm-td text-right tabular-nums">{line.quantity}</td>
                      <td className="bm-td text-xs text-slate-500">{line.unitLabel}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(line.unitPrice)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold text-slate-900">
                        {formatVND(line.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
