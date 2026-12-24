import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Search } from 'lucide-react';
import { collectionsApi } from '@/features/collection/api';
import type { ReceiptDetail, ReceiptRow } from '@/features/collection/types';
import { PAYMENT_METHOD_LABELS, SOURCE_KIND_LABELS } from '@/lib/labels';
import { formatDateTime, formatPeriod, formatVND } from '@/lib/format';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { TableStatus } from '@/components/ui/TableStatus';
import { Badge } from '@/components/ui/Badge';
import { runReported } from '@/lib/withMock';
import { Figures } from '@/components/ui/Figures';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';

export const ReceiptsPage: React.FC = () => {
  const [receiptNo, setReceiptNo] = useState('');
  const [apartmentId, setApartmentId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [detail, setDetail] = useState<ReceiptDetail | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfFile, setPdfFile] = useState('phieu-thu.pdf');

  const { data: receiptsPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['receipts', { receiptNo, apartmentId, fromDate, toDate, page, size }],
    queryFn: () =>
      collectionsApi.getReceipts({
        receiptNo: receiptNo || undefined,
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        size,
      }),
  });

  const openDetail = async (row: ReceiptRow) => {
    await runReported(async () => setDetail(await collectionsApi.getReceiptDetail(row.id)));
  };

  const openPdf = async (row: { id: number; receiptNo: string; apartmentCode: string }) => {
    await runReported(async () => {
      const blob = await collectionsApi.getReceiptPdf(row.id);
      setPdfTitle(`Phiếu thu ${row.receiptNo}, căn ${row.apartmentCode}`);
      setPdfFile(`${row.receiptNo}.pdf`);
      setPdfBlob(blob);
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="bm-page-title">Phiếu thu</h1>
        <p className="bm-page-subtitle">
          Tra phiếu đã lập, xem từng khoản thu và in lại.
        </p>
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-ink-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={receiptNo}
            onChange={(e) => {
              setReceiptNo(e.target.value);
              setPage(0);
            }}
            placeholder="Mã phiếu thu (PT-...)"
            className="bm-input pl-9"
          />
        </div>
        <ApartmentSelect
          value={apartmentId}
          onChange={(id) => {
            setApartmentId(id ? String(id) : '');
            setPage(0);
          }}
          placeholder="Tất cả căn hộ"
        />
        <input
          type="date"
          aria-label="Từ ngày"
          max={toDate || undefined}
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(0);
          }}
          className="bm-input"
          title="Từ ngày"
        />
        <input
          type="date"
          aria-label="Đến ngày"
          min={fromDate || undefined}
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(0);
          }}
          className="bm-input"
          title="Đến ngày"
        />
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Số phiếu</th>
                <th className="bm-th">Căn hộ</th>
                <th className="bm-th">Người nộp tiền</th>
                <th className="bm-th">Hình thức</th>
                <th className="bm-th">Ngày giờ thu</th>
                <th className="bm-th">Thu ngân</th>
                <th className="bm-th text-right">Tổng tiền thu</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!receiptsPage?.items.length ? (
                <TableStatus colSpan={8} loading={isLoading} error={isError} empty="Không có phiếu thu nào phù hợp." onRetry={refetch} />
              ) : (
                receiptsPage.items.map((r) => (
                  <tr key={r.id}>
                    <td className="bm-td tabular-nums font-semibold">{r.receiptNo}</td>
                    <td className="bm-td font-semibold text-ink-900">{r.apartmentCode}</td>
                    <td className="bm-td">{r.payerName}</td>
                    <td className="bm-td">
                      <Badge
                        label={PAYMENT_METHOD_LABELS[r.paymentMethod]}
                        tone={r.paymentMethod === 'BANK_TRANSFER' ? 'plain' : 'plain'}
                      />
                    </td>
                    <td className="bm-td tabular-nums">{formatDateTime(r.paymentDate)}</td>
                    <td className="bm-td text-ink-600">{r.cashierName}</td>
                    <td className="bm-td text-right tabular-nums font-semibold">
                      {formatVND(r.totalAmount)}
                    </td>
                    <td className="bm-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(r)}
                          className="bm-row-action"
                        >
                          Chi tiết
                        </button>
                        <button
                          type="button"
                          onClick={() => openPdf(r)}
                          className="bm-row-action"
                        >
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {receiptsPage && (
          <Pagination
            page={receiptsPage.page}
            size={receiptsPage.size}
            totalElements={receiptsPage.totalElements}
            totalPages={receiptsPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Receipt Detail Modal (C04) */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={`Chi tiết phiếu thu ${detail?.receiptNo ?? ''}`}
        subtitle={`Căn ${detail?.apartmentCode ?? ''}, thu lúc ${formatDateTime(detail?.paymentDate)}`}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setDetail(null)} className="bm-btn-secondary">
              Đóng
            </button>
            {detail && (
              <button type="button" onClick={() => openPdf(detail)} className="bm-btn-primary">
                <FileText className="h-4 w-4" />
                Xem bản in
              </button>
            )}
          </>
        }
      >
        {detail && (
          <div className="space-y-4">
            <Figures
              items={[
                { label: 'Người nộp', value: detail.payerName },
                { label: 'Hình thức', value: PAYMENT_METHOD_LABELS[detail.paymentMethod] },
                { label: 'Công khai bảng tin', value: detail.allowPublicDisclosure ? 'Có' : 'Không' },
                { label: 'Tổng tiền thu', value: formatVND(detail.totalAmount) },
              ]}
            />


            {detail.note && (
              <div className="bm-note">
                Ghi chú: {detail.note}
              </div>
            )}

            <div className="overflow-x-auto border border-ink-200 rounded-md">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Loại khoản thu</th>
                    <th className="bm-th">Diễn giải</th>
                    <th className="bm-th">Kỳ, nhà cung cấp</th>
                    <th className="bm-th text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.items.map((item) => (
                    <tr key={item.id}>
                      <td className="bm-td">
                        <Badge meta={SOURCE_KIND_LABELS[item.sourceKind]} />
                      </td>
                      <td className="bm-td font-medium text-ink-900">{item.description}</td>
                      <td className="bm-td text-ink-500">
                        {item.period ? formatPeriod(item.period) : '—'}
                        {item.provider ? `, ${item.provider}` : ''}
                      </td>
                      <td className="bm-td text-right tabular-nums font-semibold text-ink-900">
                        {formatVND(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <PdfPreviewModal
        open={!!pdfBlob}
        onClose={() => setPdfBlob(null)}
        title={pdfTitle}
        filename={pdfFile}
        blob={pdfBlob}
      />
    </div>
  );
};
