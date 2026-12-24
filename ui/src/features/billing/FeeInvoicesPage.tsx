import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { billingApi } from '@/features/billing/api';
import type { FeeType, InvoiceDetail, PaymentStatus } from '@/features/billing/types';
import { FEE_TYPE_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/labels';
import { currentYearMonth, formatArea, formatDateTime, formatPeriod, formatVND } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';
import { runReported } from '@/lib/withMock';
import { Figures } from '@/components/ui/Figures';
import { Tabs } from '@/components/ui/Tabs';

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
  const [stmtAptId, setStmtAptId] = useState(0);
  const [stmtPeriod, setStmtPeriod] = useState(currentYearMonth());

  const { data: invoicesPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['fee-invoices', { apartmentId, period, feeType, status, page, size }],
    queryFn: () =>
      billingApi.getInvoices({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        period: period || undefined,
        feeType: feeType || undefined,
        status: status || undefined,
        page,
        size,
      }),
    enabled: subTab === 'list',
  });

  const { data: statement, isLoading: stmtLoading, isError: stmtError } = useQuery({
    queryKey: ['fee-statement', stmtAptId, stmtPeriod],
    queryFn: () => billingApi.getFeeStatement({ apartmentId: stmtAptId, period: stmtPeriod }),
    enabled: subTab === 'statement' && !!stmtAptId && !!stmtPeriod,
  });

  const generateMutation = useMutation({
    mutationFn: () => billingApi.generateInvoices({ period: genPeriod }),
    onSuccess: (res) => {
      toast.success(
        `Đã lập hóa đơn kỳ ${formatPeriod(res.period)}`,
        `Tạo mới: ${res.createdCount} hóa đơn. Bỏ qua ${res.skippedCount} hóa đơn đã có.`,
      );
      qc.invalidateQueries({ queryKey: ['fee-invoices'] });
      qc.invalidateQueries({ queryKey: ['fee-statement'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setGenOpen(false);
    },
  });

  const openDetail = async (id: number) => {
    await runReported(async () => setDetailInvoice(await billingApi.getInvoiceDetail(id)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Hóa đơn phí</h1>
          <p className="bm-page-subtitle">
            Hóa đơn phí dịch vụ, quản lý và gửi xe của từng căn theo tháng.
          </p>
        </div>
        <button type="button" onClick={() => setGenOpen(true)} className="bm-btn-primary">
          Lập hóa đơn theo kỳ
        </button>
      </div>

      <Tabs
        tabs={[
          { key: 'list', label: 'Danh sách hóa đơn' },
          { key: 'statement', label: 'Bảng kê theo căn' },
        ]}
        active={subTab}
        onChange={setSubTab}
      />


      {subTab === 'list' ? (
        <>
          <div className="bm-filters sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <ApartmentSelect
          value={apartmentId}
          onChange={(id) => {
            setApartmentId(id ? String(id) : '');
            setPage(0);
          }}
          placeholder="Tất cả căn hộ"
        />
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
              <option value="SERVICE">Phí dịch vụ</option>
              <option value="MANAGEMENT">Phí quản lý</option>
              <option value="PARKING">Phí gửi xe</option>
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
              <option value="UNPAID">Chưa thanh toán</option>
              <option value="PARTIAL">Thanh toán một phần</option>
              <option value="PAID">Đã thanh toán</option>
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
                  {!invoicesPage?.items.length ? (
                <TableStatus colSpan={9} loading={isLoading} error={isError} empty="Không có hóa đơn nào khớp bộ lọc." onRetry={refetch} />
              ) : (
                    invoicesPage.items.map((inv) => (
                      <tr key={inv.id}>
                        <td className="bm-td font-semibold text-ink-900">{inv.apartmentCode}</td>
                        <td className="bm-td tabular-nums">{formatPeriod(inv.period)}</td>
                        <td className="bm-td">
                          <Badge meta={FEE_TYPE_LABELS[inv.feeType]} />
                        </td>
                        <td className="bm-td font-medium text-ink-900">{inv.title}</td>
                        <td className="bm-td text-right tabular-nums">{formatVND(inv.amount)}</td>
                        <td className="bm-td text-right tabular-nums">
                          {formatVND(inv.paidAmount)}
                        </td>
                        <td className="bm-td text-right tabular-nums font-semibold">
                          {formatVND(inv.outstanding)}
                        </td>
                        <td className="bm-td">
                          <Badge meta={PAYMENT_STATUS_LABELS[inv.status]} />
                        </td>
                        <td className="bm-td text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(inv.id)}
                            className="bm-row-action"
                          >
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
          <div className="bm-filters sm:grid-cols-2 gap-3 max-w-xl">
            <Field label="Chọn căn hộ">
              <ApartmentSelect value={stmtAptId} onChange={setStmtAptId} />
            </Field>
            <Field label="Kỳ">
              <input
                type="month"
                value={stmtPeriod}
                onChange={(e) => setStmtPeriod(e.target.value)}
                className="bm-input"
              />
            </Field>
          </div>

          {!stmtAptId ? (
            <p className="py-8 text-ink-500">Chọn căn hộ để xem bảng kê.</p>
          ) : stmtLoading ? (
            <p className="py-8 text-ink-500">Đang tải bảng kê...</p>
          ) : stmtError ? (
            <p className="py-8 text-ink-500">Không tải được bảng kê. Chọn lại căn hộ hoặc kỳ để thử lại.</p>
          ) : statement ? (
            <>
              <Figures
                items={[
                  { label: `Phải nộp kỳ ${formatPeriod(statement.period)}`, value: formatVND(statement.totalAmount) },
                  { label: 'Đã nộp', value: formatVND(statement.totalPaid) },
                  {
                    label: 'Còn nợ',
                    value: formatVND(statement.totalOutstanding),
                    className: statement.totalOutstanding > 0 ? 'text-bad-700' : 'text-ink-900',
                  },
                ]}
              />


              <div className="bm-card overflow-x-auto">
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
                        <td colSpan={6} className="bm-td text-center py-8 text-ink-500">
                          Căn hộ {statement.apartmentCode} chưa có hóa đơn trong kỳ {formatPeriod(statement.period)}.
                        </td>
                      </tr>
                    ) : (
                      statement.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="bm-td">
                            <Badge meta={FEE_TYPE_LABELS[inv.feeType]} />
                          </td>
                          <td className="bm-td font-medium text-ink-900">{inv.title}</td>
                          <td className="bm-td text-right tabular-nums">{formatVND(inv.amount)}</td>
                          <td className="bm-td text-right tabular-nums">
                            {formatVND(inv.paidAmount)}
                          </td>
                          <td className="bm-td text-right tabular-nums font-semibold">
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
        title="Lập hóa đơn theo kỳ"
        subtitle="Số tiền tính theo diện tích, số xe và đơn giá đang hiệu lực. Hóa đơn đã có của kỳ được giữ nguyên."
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
              {generateMutation.isPending ? 'Đang lập hóa đơn...' : 'Lập hóa đơn'}
            </button>
          </>
        }
      >
        <Field label="Kỳ hóa đơn *">
          <input
            type="month"
            value={genPeriod}
            onChange={(e) => setGenPeriod(e.target.value)}
            className="bm-input"
          />
        </Field>
      </Modal>

      {/* Modal Chi tiết hóa đơn (B09) */}
      <Modal
        open={!!detailInvoice}
        onClose={() => setDetailInvoice(null)}
        title={`Hóa đơn căn ${detailInvoice?.apartmentCode ?? ''}`}
        subtitle={`${detailInvoice?.title ?? ''}, lập lúc ${formatDateTime(detailInvoice?.generatedAt)}`}
        size="lg"
        footer={
          <button type="button" onClick={() => setDetailInvoice(null)} className="bm-btn-secondary">
            Đóng
          </button>
        }
      >
        {detailInvoice && (
          <div className="space-y-4">
            <Figures
              items={[
                { label: 'Diện tích lúc lập', value: formatArea(detailInvoice.areaSnapshot) },
                { label: 'Phải nộp', value: formatVND(detailInvoice.amount) },
                { label: 'Đã nộp', value: formatVND(detailInvoice.paidAmount) },
                { label: 'Còn nợ', value: formatVND(detailInvoice.outstanding) },
              ]}
            />


            <div className="overflow-x-auto border border-ink-200 rounded-md">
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
                      <td className="bm-td font-medium text-ink-800">{line.description}</td>
                      <td className="bm-td text-right tabular-nums">{line.quantity.toLocaleString('vi-VN')}</td>
                      <td className="bm-td text-ink-500">{line.unitLabel}</td>
                      <td className="bm-td text-right tabular-nums">{formatVND(line.unitPrice)}</td>
                      <td className="bm-td text-right tabular-nums font-semibold text-ink-900">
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
