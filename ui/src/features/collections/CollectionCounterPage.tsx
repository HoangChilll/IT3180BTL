import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  HeartHandshake,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { collectionsService } from '@/services/collectionsService';
import { billingService } from '@/services/billingService';
import { AppApiError, isMockEnabled } from '@/lib/axios';
import type { DebtSummary, PaymentLineInput, PaymentMethod, ReceiptDetail } from '@/types/api';
import { PAYMENT_STATUS_LABELS, SOURCE_KIND_LABELS } from '@/lib/labels';
import {
  currentYearMonth,
  formatArea,
  formatPeriod,
  formatVND,
  generateUUIDv4,
} from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';
import { toast } from '@/lib/toast';

interface DonationDraft {
  campaignId: number;
  campaignName: string;
  amount: number;
}

export const CollectionCounterPage: React.FC = () => {
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();

  // Tra nợ (C01)
  const [apartmentCode, setApartmentCode] = useState(
    // Căn A-1201 chỉ có trong dữ liệu mẫu; ở Live API để trống cho thủ quỹ tự nhập
    searchParams.get('code') || (isMockEnabled() ? 'A-1201' : ''),
  );
  const [throughPeriod, setThroughPeriod] = useState(currentYearMonth());
  const [debt, setDebt] = useState<DebtSummary | null>(null);
  const [loadingDebt, setLoadingDebt] = useState(false);

  // Chọn khoản nợ bắt buộc & số tiền thu từng dòng
  const [selectedDebts, setSelectedDebts] = useState<Record<string, boolean>>({});
  const [debtAmounts, setDebtAmounts] = useState<Record<string, number>>({});

  // Đóng góp tự nguyện
  const [donations, setDonations] = useState<DonationDraft[]>([]);
  const [pickCampaignId, setPickCampaignId] = useState<number>(0);
  const [pickDonationAmount, setPickDonationAmount] = useState<number>(200000);

  // Cột phải: Thông tin phiếu thu (C02)
  const [payerName, setPayerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [allowPublicDisclosure, setAllowPublicDisclosure] = useState(false);
  const [note, setNote] = useState('');

  // Idempotency-Key (UUID v4) & trạng thái lỗi / thử lại / 409
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateUUIDv4());
  const [submitting, setSubmitting] = useState(false);
  const [retryableError, setRetryableError] = useState<string | null>(null);
  const [conflict409, setConflict409] = useState<string | null>(null);

  // Hộp thoại PDF sau khi lập phiếu thành công (C05)
  const [createdReceipt, setCreatedReceipt] = useState<ReceiptDetail | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);

  // Danh sách đợt đóng góp ACTIVE (B03)
  const { data: activeCampaignsPage } = useQuery({
    queryKey: ['campaigns', 'active-for-counter'],
    queryFn: () => billingService.getCampaigns({ status: 'ACTIVE', page: 0, size: 50 }),
  });

  const activeCampaigns = activeCampaignsPage?.items ?? [];

  useEffect(() => {
    if (!pickCampaignId && activeCampaigns.length > 0) {
      setPickCampaignId(activeCampaigns[0].id);
    }
  }, [activeCampaigns, pickCampaignId]);

  const lookupDebts = async (codeOverride?: string) => {
    const codeToQuery = (codeOverride ?? apartmentCode).trim();
    if (!codeToQuery) return;
    setLoadingDebt(true);
    setRetryableError(null);
    setConflict409(null);
    try {
      const res = await collectionsService.getDebts({
        apartmentCode: codeToQuery,
        throughPeriod,
      });
      setDebt(res);
      setPayerName(res.representativeName ?? '');

      // Mặc định chọn toàn bộ khoản nợ với số tiền = outstanding
      const sel: Record<string, boolean> = {};
      const amts: Record<string, number> = {};
      res.items.forEach((item) => {
        const key = `${item.sourceKind}-${item.sourceId}`;
        sel[key] = true;
        amts[key] = item.outstanding;
      });
      setSelectedDebts(sel);
      setDebtAmounts(amts);
      setDonations([]);
      // Giao dịch mới -> sinh UUID v4 mới
      setIdempotencyKey(generateUUIDv4());
    } catch {
      setDebt(null);
    } finally {
      setLoadingDebt(false);
    }
  };

  // Tự động tra căn mặc định khi vào trang
  useEffect(() => {
    if (apartmentCode) {
      lookupDebts(apartmentCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addDonationLine = () => {
    const camp = activeCampaigns.find((c) => c.id === pickCampaignId);
    if (!camp || pickDonationAmount <= 0) return;
    setDonations((prev) => {
      const exists = prev.find((d) => d.campaignId === camp.id);
      if (exists) {
        return prev.map((d) =>
          d.campaignId === camp.id ? { ...d, amount: d.amount + pickDonationAmount } : d,
        );
      }
      return [...prev, { campaignId: camp.id, campaignName: camp.name, amount: pickDonationAmount }];
    });
  };

  // Tổng hợp các dòng sẽ gửi lên C02
  const paymentItems: PaymentLineInput[] = [];
  if (debt) {
    debt.items.forEach((item) => {
      const key = `${item.sourceKind}-${item.sourceId}`;
      const amt = Number(debtAmounts[key] || 0);
      if (selectedDebts[key] && amt > 0) {
        paymentItems.push({
          sourceKind: item.sourceKind,
          sourceId: item.sourceId,
          amount: amt,
        });
      }
    });
  }
  donations.forEach((d) => {
    if (d.amount > 0) {
      paymentItems.push({
        sourceKind: 'DONATION',
        sourceId: d.campaignId,
        amount: d.amount,
      });
    }
  });

  const totalCollect = paymentItems.reduce((s, x) => s + x.amount, 0);

  const handleSubmitReceipt = async (isRetry = false) => {
    if (!debt) return;
    if (!payerName.trim()) {
      toast.warning('Thiếu thông tin', 'Vui lòng nhập tên người nộp tiền.');
      return;
    }
    if (paymentItems.length === 0) {
      toast.warning('Chưa chọn khoản thu', 'Vui lòng chọn ít nhất một khoản nợ hoặc khoản đóng góp.');
      return;
    }

    setSubmitting(true);
    setRetryableError(null);
    setConflict409(null);

    // Giữ nguyên idempotencyKey khi bấm "Thử lại", dùng key hiện tại cho giao dịch mới
    const keyToUse = idempotencyKey;

    try {
      const { receipt, isReplay } = await collectionsService.createReceipt(
        {
          apartmentId: debt.apartmentId,
          payerName: payerName.trim(),
          paymentMethod,
          items: paymentItems,
          allowPublicDisclosure,
          note: note.trim() || undefined,
        },
        keyToUse,
      );

      toast.success(
        isReplay ? 'Đã khôi phục phiếu thu từ giao dịch trước' : 'Lập phiếu thu thành công',
        `Số phiếu ${receipt.receiptNo} · Tổng thu ${formatVND(receipt.totalAmount)}`,
      );

      setCreatedReceipt(receipt);
      qc.invalidateQueries({ queryKey: ['receipts'] });
      qc.invalidateQueries({ queryKey: ['fee-invoices'] });
      qc.invalidateQueries({ queryKey: ['utility-bills'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });

      // Tiền đã thu xong. Lỗi tải PDF không được báo thành lỗi giao dịch: chỉ nhắc in lại ở trang Tra cứu.
      try {
        setPdfBlob(await collectionsService.getReceiptPdf(receipt.id));
      } catch {
        toast.warning('Phiếu đã lập nhưng chưa tải được PDF', `Mở "Tra cứu phiếu thu" để in lại ${receipt.receiptNo}.`);
      }

      // Làm mới công nợ căn hộ & sinh UUID v4 mới cho giao dịch kế tiếp
      await lookupDebts(debt.apartmentCode);
      setNote('');
      setAllowPublicDisclosure(false);
    } catch (err) {
      if (err instanceof AppApiError) {
        if (err.status === 409) {
          setConflict409(
            err.message ||
              'Nội dung phiếu thu đã thay đổi so với lần gửi trước của cùng mã giao dịch. Vui lòng tạo mã giao dịch mới.',
          );
          toast.error('Xung đột giao dịch (409)', err.message);
        } else if (err.status === 0 || err.status >= 500) {
          setRetryableError(
            `${err.message} (Mã giao dịch ${keyToUse} được giữ nguyên để thử lại an toàn, tránh thu trùng.)`,
          );
        } else {
          toast.error(`Lỗi lập phiếu (${err.code})`, err.message);
        }
      } else {
        setRetryableError(
          `Lỗi kết nối mạng${isRetry ? ' khi thử lại' : ''}. Bấm "Thử lại" để gửi lại đúng giao dịch này mà không bị thu trùng.`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="bm-page-title">Quầy thu tiền & Lập phiếu thu</h1>
        <p className="bm-page-subtitle">
          Tra công nợ đến kỳ đã chọn, thu kèm tiền điện nước và đóng góp tự nguyện. Mỗi giao dịch có mã riêng nên bấm lại không bị thu trùng.
        </p>
      </div>

      {/* Thanh tra nợ căn hộ (C01) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupDebts();
        }}
        className="bm-card p-4 flex flex-wrap items-end gap-3"
      >
        <div className="w-full sm:w-56">
          <label className="bm-label">Mã căn hộ *</label>
          <input
            value={apartmentCode}
            onChange={(e) => setApartmentCode(e.target.value)}
            placeholder="VD: P501"
            className="bm-input font-semibold uppercase"
          />
        </div>
        <div className="w-full sm:w-48">
          <label className="bm-label">Tính nợ đến hết kỳ</label>
          <input
            type="month"
            value={throughPeriod}
            onChange={(e) => setThroughPeriod(e.target.value)}
            className="bm-input"
          />
        </div>
        <button type="submit" disabled={loadingDebt} className="bm-btn-primary">
          <Search className="h-4 w-4" />
          {loadingDebt ? 'Đang tra cứu...' : 'Tra công nợ'}
        </button>
      </form>

      {/* Bố cục 2 cột trọng tâm */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* CỘT TRÁI (2/3): Thông tin căn, bảng khoản nợ & đóng góp tự nguyện */}
        <div className="xl:col-span-2 space-y-5">
          {debt ? (
            <>
              {/* Thông tin căn hộ */}
              <div className="bm-card p-4 flex flex-wrap items-center justify-between gap-4 bg-indigo-50/40 border-indigo-200/70">
                <div>
                  <div className="text-xs text-indigo-700 font-semibold uppercase">Thông tin căn hộ</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">
                    {debt.apartmentCode}{' '}
                    <span className="text-sm font-normal text-slate-600">
                      · {formatArea(debt.area)} · Đại diện: <strong>{debt.representativeName ?? 'Chưa có'}</strong>
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">
                    Tổng nợ bắt buộc đến {formatPeriod(debt.throughPeriod)}
                  </div>
                  <div className="text-xl font-bold text-rose-700 tabular-nums">
                    {formatVND(debt.totalOutstanding)}
                  </div>
                </div>
              </div>

              {/* Bảng các khoản nợ bắt buộc (INVOICE, UTILITY) */}
              <div className="bm-card overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Các khoản nợ bắt buộc (Phí chung cư & Thu hộ tiện ích)
                  </h2>
                  <span className="text-xs text-slate-500">Cho phép sửa số tiền để thu một phần</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr>
                        <th className="bm-th w-10 text-center">Chọn</th>
                        <th className="bm-th">Nguồn</th>
                        <th className="bm-th">Kỳ</th>
                        <th className="bm-th">Nội dung khoản nợ</th>
                        <th className="bm-th text-right">Còn nợ</th>
                        <th className="bm-th text-right w-36">Thu lần này</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debt.items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="bm-td text-center py-8 text-emerald-700 font-medium">
                            <CheckCircle2 className="h-5 w-5 inline-block mr-1.5" />
                            Căn hộ đã hoàn thành toàn bộ khoản nợ bắt buộc đến kỳ {formatPeriod(debt.throughPeriod)}.
                          </td>
                        </tr>
                      ) : (
                        debt.items.map((item) => {
                          const key = `${item.sourceKind}-${item.sourceId}`;
                          const checked = !!selectedDebts[key];
                          const val = debtAmounts[key] ?? item.outstanding;
                          return (
                            <tr key={key} className={checked ? 'bg-indigo-50/20' : 'opacity-60'}>
                              <td className="bm-td text-center">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    setSelectedDebts((p) => ({ ...p, [key]: e.target.checked }))
                                  }
                                />
                              </td>
                              <td className="bm-td">
                                <Badge meta={SOURCE_KIND_LABELS[item.sourceKind]} />
                              </td>
                              <td className="bm-td tabular-nums text-xs whitespace-nowrap">{formatPeriod(item.period)}</td>
                              <td className="bm-td min-w-[200px]">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="font-medium text-slate-900">{item.label}</span>
                                  <Badge meta={PAYMENT_STATUS_LABELS[item.status]} />
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-500">
                                  <span className="whitespace-nowrap">Phải nộp {formatVND(item.amount)}</span>
                                  {' · '}
                                  <span className="whitespace-nowrap">Đã nộp {formatVND(item.paidAmount)}</span>
                                </div>
                              </td>
                              <td className="bm-td text-right tabular-nums font-semibold text-rose-700 whitespace-nowrap">
                                {formatVND(item.outstanding)}
                              </td>
                              <td className="bm-td text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={item.outstanding}
                                  step={1000}
                                  disabled={!checked}
                                  value={val}
                                  onChange={(e) => {
                                    const n = Math.min(item.outstanding, Math.max(0, Number(e.target.value)));
                                    setDebtAmounts((p) => ({ ...p, [key]: n }));
                                  }}
                                  className="bm-input !py-1.5 text-right tabular-nums font-semibold"
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Khu vực Thêm khoản đóng góp tự nguyện (B03 ACTIVE) */}
              <div className="bm-card p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Thêm khoản đóng góp tự nguyện (Đợt đang mở)
                  </h2>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[220px]">
                    <label className="bm-label">Đợt đóng góp</label>
                    <select
                      value={pickCampaignId}
                      onChange={(e) => setPickCampaignId(Number(e.target.value))}
                      className="bm-select"
                    >
                      {activeCampaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-44">
                    <label className="bm-label">Số tiền ủng hộ (VNĐ)</label>
                    <input
                      type="number"
                      min={10000}
                      step={50000}
                      value={pickDonationAmount}
                      onChange={(e) => setPickDonationAmount(Number(e.target.value))}
                      className="bm-input text-right tabular-nums"
                    />
                  </div>
                  <button type="button" onClick={addDonationLine} className="bm-btn-secondary">
                    <Plus className="h-4 w-4" />
                    Thêm vào phiếu
                  </button>
                </div>

                {donations.length > 0 && (
                  <div className="divide-y divide-slate-100 border border-emerald-200 rounded-xl bg-emerald-50/40">
                    {donations.map((d) => (
                      <div key={d.campaignId} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <Badge meta={SOURCE_KIND_LABELS.DONATION} className="mr-2" />
                          <span className="text-sm font-medium text-slate-900">{d.campaignName}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {formatVND(d.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDonations((prev) => prev.filter((x) => x.campaignId !== d.campaignId))
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bm-card p-10 text-center text-sm text-slate-400">
              Nhập mã căn hộ ở phía trên và bấm <strong>Tra công nợ</strong> để bắt đầu lập phiếu thu.
            </div>
          )}
        </div>

        {/* CỘT PHẢI (1/3): Tóm tắt phiếu thu & Idempotency */}
        <div className="bm-card p-5 space-y-4 sticky top-20">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-indigo-700" />
              Tóm tắt Phiếu thu
            </h2>
            {debt && <span className="text-xs font-bold text-indigo-700">{debt.apartmentCode}</span>}
          </div>

          <div className="space-y-3">
            <div>
              <label className="bm-label">Tên người nộp tiền *</label>
              <input
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                placeholder="Tự điền từ người đại diện căn hộ"
                className="bm-input"
              />
            </div>

            <div>
              <label className="bm-label">Phương thức thanh toán *</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 'CASH', label: 'Tiền mặt' },
                    { value: 'BANK_TRANSFER', label: 'Chuyển khoản' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setPaymentMethod(m.value)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      paymentMethod === m.value
                        ? 'border-indigo-700 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPublicDisclosure}
                onChange={(e) => setAllowPublicDisclosure(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong>Đồng ý công khai trên bảng tin</strong>
                <br />
                <span className="text-slate-500">
                  Mặc định không chọn; dùng cho báo cáo đóng góp chế độ Bảng tin.
                </span>
              </span>
            </label>

            <div>
              <label className="bm-label">Ghi chú phiếu thu</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Chuyển khoản Vietcombank / Nộp tại quầy..."
                className="bm-input"
              />
            </div>
          </div>

          {/* Idempotency-Key indicator */}
          <div className="rounded-lg bg-slate-100/80 px-3 py-2 text-[11px] text-slate-600 flex items-center justify-between gap-2">
            <span className="truncate">
              <strong>Mã giao dịch:</strong> <code className="font-mono">{idempotencyKey}</code>
            </span>
            <button
              type="button"
              onClick={() => {
                setIdempotencyKey(generateUUIDv4());
                setConflict409(null);
                setRetryableError(null);
              }}
              className="text-indigo-700 hover:underline shrink-0 font-semibold"
              title="Tạo mã giao dịch mới"
            >
              Mã mới
            </button>
          </div>

          {/* Cảnh báo 409 Conflict */}
          {conflict409 && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Trùng mã giao dịch:</strong> {conflict409}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIdempotencyKey(generateUUIDv4());
                  setConflict409(null);
                }}
                className="bm-btn-danger !py-1.5 text-xs w-full"
              >
                Tạo mã giao dịch mới
              </button>
            </div>
          )}

          {/* Cảnh báo lỗi mạng cho phép Thử lại cùng UUID */}
          {retryableError && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
              <div>{retryableError}</div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmitReceipt(true)}
                className="bm-btn-secondary !py-1.5 text-xs w-full border-amber-400 bg-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Thử lại giao dịch này
              </button>
            </div>
          )}

          {/* Tổng tiền thu nổi bật */}
          <div className="rounded-xl bg-bluemoon-900 text-white p-4">
            <div className="flex items-center justify-between text-xs text-indigo-200">
              <span>Tổng tiền thu ({paymentItems.length} khoản)</span>
              <span>VNĐ</span>
            </div>
            <div className="text-2xl font-bold mt-1 tabular-nums">{formatVND(totalCollect)}</div>
          </div>

          <button
            type="button"
            disabled={!debt || submitting || totalCollect <= 0}
            onClick={() => handleSubmitReceipt(false)}
            className="bm-btn-primary w-full py-2.5 text-sm font-semibold"
          >
            {submitting ? 'Đang xử lý & Lập phiếu...' : 'Xác nhận thu & Lập phiếu'}
          </button>
        </div>
      </div>

      {/* Hộp thoại xem/in PDF ngay sau khi lập phiếu thành công (C05) */}
      <PdfPreviewModal
        open={!!pdfBlob}
        onClose={() => setPdfBlob(null)}
        title={`Phiếu thu ${createdReceipt?.receiptNo ?? ''} · Căn ${createdReceipt?.apartmentCode ?? ''}`}
        filename={`${createdReceipt?.receiptNo ?? 'phieu-thu'}.pdf`}
        blob={pdfBlob}
      />
    </div>
  );
};
