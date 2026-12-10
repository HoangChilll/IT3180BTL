import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, FileText, Search } from 'lucide-react';
import { collectionsService } from '@/services/collectionsService';
import { residencyService } from '@/services/residencyService';
import type { ReceiptDetail, ReceiptRow } from '@/types/api';
import { PAYMENT_METHOD_LABELS, SOURCE_KIND_LABELS } from '@/lib/labels';
import { formatDateTime, formatPeriod, formatVND } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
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

  const { data: apartmentsPage } = useQuery({
    queryKey: ['apartments', 'all'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
  });

  const { data: receiptsPage, isLoading } = useQuery({
    queryKey: ['receipts', { receiptNo, apartmentId, fromDate, toDate, page, size }],
    queryFn: () =>
      collectionsService.getReceipts({
        receiptNo: receiptNo || undefined,
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        size,
      }),
  });

  const openDetail = async (row: ReceiptRow) => {
    const res = await collectionsService.getReceiptDetail(row.id);
    setDetail(res);
  };

  const openPdf = async (row: { id: number; receiptNo: string; apartmentCode: string }) => {
    const blob = await collectionsService.getReceiptPdf(row.id);
    setPdfTitle(`Phiếu thu ${row.receiptNo} · Căn ${row.apartmentCode}`);
    setPdfFile(`${row.receiptNo}.pdf`);
    setPdfBlob(blob);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Tra cứu Phiếu thu (C03–C05)</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Tìm kiếm phiếu thu theo mã phiếu, căn hộ, khoảng ngày thanh toán; xem chi tiết từng dòng thu và in lại PDF
        </p>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
          type="date"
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
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="bm-td text-center py-8 text-slate-400">
                    Đang tải danh sách phiếu thu...
                  </td>
                </tr>
              ) : !receiptsPage?.items.length ? (
                <tr>
                  <td colSpan={8} className="bm-td text-center py-8 text-slate-400">
                    Không có phiếu thu nào phù hợp.
                  </td>
                </tr>
              ) : (
                receiptsPage.items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="bm-td font-mono font-bold text-indigo-900">{r.receiptNo}</td>
                    <td className="bm-td font-semibold text-slate-900">{r.apartmentCode}</td>
                    <td className="bm-td">{r.payerName}</td>
                    <td className="bm-td">
                      <Badge
                        label={PAYMENT_METHOD_LABELS[r.paymentMethod]}
                        tone={r.paymentMethod === 'BANK_TRANSFER' ? 'sky' : 'emerald'}
                      />
                    </td>
                    <td className="bm-td tabular-nums text-xs">{formatDateTime(r.paymentDate)}</td>
                    <td className="bm-td text-xs text-slate-600">{r.cashierName}</td>
                    <td className="bm-td text-right tabular-nums font-bold text-emerald-700">
                      {formatVND(r.totalAmount)}
                    </td>
                    <td className="bm-td text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetail(r)}
                          className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Chi tiết
                        </button>
                        <button
                          type="button"
                          onClick={() => openPdf(r)}
                          className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5 text-indigo-600" />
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
        title={`Chi tiết Phiếu thu ${detail?.receiptNo ?? ''}`}
        subtitle={`Căn ${detail?.apartmentCode ?? ''} · Thu lúc ${formatDateTime(detail?.paymentDate)}`}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setDetail(null)} className="bm-btn-secondary">
              Đóng
            </button>
            {detail && (
              <button type="button" onClick={() => openPdf(detail)} className="bm-btn-primary">
                <FileText className="h-4 w-4" />
                Xem / In bản PDF
              </button>
            )}
          </>
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 rounded-xl p-3.5 text-xs">
              <div>
                <div className="text-slate-500">Người nộp</div>
                <div className="font-semibold text-slate-900 mt-0.5">{detail.payerName}</div>
              </div>
              <div>
                <div className="text-slate-500">Hình thức</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {PAYMENT_METHOD_LABELS[detail.paymentMethod]}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Công khai bảng tin</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {detail.allowPublicDisclosure ? 'Có' : 'Không'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Tổng tiền thu</div>
                <div className="font-bold text-emerald-700 mt-0.5 tabular-nums">
                  {formatVND(detail.totalAmount)}
                </div>
              </div>
            </div>

            {detail.note && (
              <div className="text-xs text-slate-600 bg-indigo-50/50 border border-indigo-100 rounded-lg p-3">
                <strong>Ghi chú:</strong> {detail.note}
              </div>
            )}

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="bm-th">Loại khoản thu</th>
                    <th className="bm-th">Diễn giải</th>
                    <th className="bm-th">Kỳ / Nhà cung cấp</th>
                    <th className="bm-th text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.items.map((item) => (
                    <tr key={item.id}>
                      <td className="bm-td">
                        <Badge meta={SOURCE_KIND_LABELS[item.sourceKind]} />
                      </td>
                      <td className="bm-td font-medium text-slate-900">{item.description}</td>
                      <td className="bm-td text-xs text-slate-500">
                        {item.period ? formatPeriod(item.period) : '—'}
                        {item.provider ? ` · ${item.provider}` : ''}
                      </td>
                      <td className="bm-td text-right tabular-nums font-semibold text-slate-900">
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
