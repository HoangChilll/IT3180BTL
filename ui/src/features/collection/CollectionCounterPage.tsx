import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { billingApi } from '@/features/billing/api';
import { collectionsApi } from '@/features/collection/api';
import { AppApiError, isMockEnabled } from '@/lib/axios';
import type {
  CreateReceipt,
  DebtSummary,
  PaymentLineInput,
  PaymentMethod,
  ReceiptDetail,
} from '@/features/collection/types';
import { PAYMENT_STATUS_LABELS, SOURCE_KIND_LABELS } from '@/lib/labels';
import { currentYearMonth, formatArea, formatPeriod, formatVND, generateUUIDv4, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Field } from '@/components/ui/Field';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';
import { Segmented } from '@/components/ui/Tabs';
import { toast } from '@/lib/toast';

interface DonationDraft {
  campaignId: number;
  campaignName: string;
  amount: number;
}

/** Phiếu đã gửi nhưng chưa biết máy chủ ghi nhận hay chưa. Gửi lại phải đúng nội dung và đúng mã giao dịch. */
interface UnconfirmedReceipt {
  payload: CreateReceipt;
  key: string;
}

const PAYMENT_METHODS: { key: PaymentMethod; label: string }[] = [
  { key: 'CASH', label: 'Tiền mặt' },
  { key: 'BANK_TRANSFER', label: 'Chuyển khoản' },
];

export const CollectionCounterPage: React.FC = () => {
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();

  // Tra nợ (C01)
  const [apartmentCode, setApartmentCode] = useState(
    // Căn A-1201 chỉ có trong dữ liệu mẫu; dùng máy chủ thì để trống cho thủ quỹ tự nhập
    searchParams.get('code') || (isMockEnabled() ? 'A-1201' : ''),
  );
  const [throughPeriod, setThroughPeriod] = useState(currentYearMonth());
  const [debt, setDebt] = useState<DebtSummary | null>(null);
  const [loadingDebt, setLoadingDebt] = useState(false);

  // Khoản nợ được chọn và số tiền thu từng dòng
  const [selectedDebts, setSelectedDebts] = useState<Record<string, boolean>>({});
  const [debtAmounts, setDebtAmounts] = useState<Record<string, number>>({});

  // Đóng góp tự nguyện
  const [donations, setDonations] = useState<DonationDraft[]>([]);
  const [pickCampaignId, setPickCampaignId] = useState<number>(0);
  const [pickDonationAmount, setPickDonationAmount] = useState<number>(200000);

  // Thông tin phiếu thu (C02)
  const [payerName, setPayerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [allowPublicDisclosure, setAllowPublicDisclosure] = useState(false);
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState<UnconfirmedReceipt | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Bản in sau khi lập phiếu (C05)
  const [createdReceipt, setCreatedReceipt] = useState<ReceiptDetail | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);

  // Chỉ lấy đợt còn trong thời hạn: đợt đang mở nhưng quá ngày sẽ bị máy chủ từ chối (B03)
  const today = todayISO();
  const { data: activeCampaignsPage } = useQuery({
    queryKey: ['campaigns', 'active-for-counter', today],
    queryFn: () => billingApi.getCampaigns({ status: 'ACTIVE', activeOn: today, page: 0, size: 100 }),
  });
  const activeCampaigns = activeCampaignsPage?.items ?? [];
  const pickedCampaign = activeCampaigns.find((c) => c.id === pickCampaignId) ?? activeCampaigns[0];

  const lookupDebts = async (code: string) => {
    const codeToQuery = code.trim();
    if (!codeToQuery || !throughPeriod) return;
    setLoadingDebt(true);
    setUnconfirmed(null);
    setSubmitError(null);
    try {
      const res = await collectionsApi.getDebts({ apartmentCode: codeToQuery, throughPeriod });
      setDebt(res);
      setPayerName(res.representativeName ?? '');
      // Mặc định thu đủ mọi khoản còn nợ
      setSelectedDebts(Object.fromEntries(res.items.map((i) => [`${i.sourceKind}-${i.sourceId}`, true])));
      setDebtAmounts(Object.fromEntries(res.items.map((i) => [`${i.sourceKind}-${i.sourceId}`, i.outstanding])));
      setDonations([]);
      setNote('');
      setAllowPublicDisclosure(false);
    } catch {
      // Lỗi đã được hiện bằng thông báo
      setDebt(null);
    } finally {
      setLoadingDebt(false);
    }
  };

  // Tự tra căn được chuyển tới từ trang hồ sơ căn hộ
  useEffect(() => {
    if (apartmentCode) void lookupDebts(apartmentCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addDonationLine = () => {
    if (!pickedCampaign || pickDonationAmount <= 0) return;
    setDonations((prev) => {
      if (prev.some((d) => d.campaignId === pickedCampaign.id)) {
        return prev.map((d) =>
          d.campaignId === pickedCampaign.id ? { ...d, amount: d.amount + pickDonationAmount } : d,
        );
      }
      return [...prev, { campaignId: pickedCampaign.id, campaignName: pickedCampaign.name, amount: pickDonationAmount }];
    });
  };

  // Các dòng sẽ gửi lên C02
  const paymentItems: PaymentLineInput[] = [
    ...(debt?.items ?? []).flatMap((item): PaymentLineInput[] => {
      const key = `${item.sourceKind}-${item.sourceId}`;
      const amount = debtAmounts[key] ?? 0;
      return selectedDebts[key] && amount > 0 ? [{ sourceKind: item.sourceKind, sourceId: item.sourceId, amount }] : [];
    }),
    ...donations.map((d): PaymentLineInput => ({ sourceKind: 'DONATION', sourceId: d.campaignId, amount: d.amount })),
  ];
  const totalCollect = paymentItems.reduce((s, x) => s + x.amount, 0);

  const sendReceipt = async ({ payload, key }: UnconfirmedReceipt, apartment: string) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { receipt, isReplay } = await collectionsApi.createReceipt(payload, key);
      setUnconfirmed(null);
      toast.success(
        isReplay ? 'Phiếu này đã được lập từ lần gửi trước' : 'Đã lập phiếu thu',
        `Số phiếu ${receipt.receiptNo}, tổng thu ${formatVND(receipt.totalAmount)}.`,
      );
      setCreatedReceipt(receipt);
      for (const name of ['receipts', 'fee-invoices', 'fee-statement', 'utility-bills', 'dashboard', 'reports']) {
        qc.invalidateQueries({ queryKey: [name] });
      }
      // Tiền đã thu xong. Lỗi tải bản in không phải lỗi giao dịch: chỉ nhắc in lại ở trang Phiếu thu.
      try {
        setPdfBlob(await collectionsApi.getReceiptPdf(receipt.id));
      } catch {
        toast.warning('Phiếu đã lập nhưng chưa tải được bản in', `Mở trang Phiếu thu để in lại ${receipt.receiptNo}.`);
      }
      await lookupDebts(apartment);
    } catch (err) {
      if (err instanceof AppApiError && err.status !== 0 && err.status < 500) {
        // Máy chủ đã từ chối rõ ràng, chưa ghi nhận khoản nào
        setUnconfirmed(null);
        setSubmitError(err.message);
      } else {
        setUnconfirmed({ payload, key });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    if (!debt) return;
    if (!payerName.trim()) {
      setSubmitError('Nhập tên người nộp tiền.');
      return;
    }
    void sendReceipt(
      {
        payload: {
          apartmentId: debt.apartmentId,
          payerName: payerName.trim(),
          paymentMethod,
          items: paymentItems,
          allowPublicDisclosure,
          note: note.trim() || undefined,
        },
        key: generateUUIDv4(),
      },
      debt.apartmentCode,
    );
  };

  // Đang gửi hoặc chưa rõ kết quả thì khóa phiếu, để lần gửi lại giống hệt lần đầu
  const frozen = submitting || !!unconfirmed;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="bm-page-title">Quầy thu tiền</h1>
        <p className="bm-page-subtitle">Tra nợ của căn hộ, chọn khoản thu rồi lập phiếu.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookupDebts(apartmentCode);
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <Field label="Mã căn hộ" className="w-full sm:w-52">
          <input
            value={apartmentCode}
            onChange={(e) => setApartmentCode(e.target.value)}
            placeholder="VD: P501"
            required
            className="bm-input"
          />
        </Field>
        <Field label="Tính nợ đến hết kỳ" className="w-full sm:w-48">
          <input
            type="month"
            value={throughPeriod}
            onChange={(e) => setThroughPeriod(e.target.value)}
            required
            className="bm-input"
          />
        </Field>
        <button type="submit" disabled={loadingDebt || frozen} className="bm-btn-secondary">
          {loadingDebt ? 'Đang tra' : 'Tra công nợ'}
        </button>
      </form>

      {!debt ? (
        <p className="border-t border-ink-200 pt-6 text-ink-500">
          {loadingDebt ? 'Đang tra công nợ' : 'Nhập mã căn hộ rồi tra công nợ để bắt đầu lập phiếu.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <fieldset disabled={frozen} className="min-w-0 space-y-5">
            <section className="bm-card">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-200 px-4 py-3">
                <div>
                  <h2 className="text-lg font-semibold text-ink-900">Căn {debt.apartmentCode}</h2>
                  <p className="text-[13px] text-ink-600">
                    {formatArea(debt.area)}, đại diện {debt.representativeName ?? 'chưa có'}
                  </p>
                </div>
                <div className="sm:text-right">
                  <div className="text-[13px] text-ink-500">Còn nợ đến kỳ {formatPeriod(debt.throughPeriod)}</div>
                  <div className={`text-lg font-semibold tabular-nums ${debt.totalOutstanding > 0 ? 'text-bad-700' : 'text-ok-700'}`}>
                    {formatVND(debt.totalOutstanding)}
                  </div>
                </div>
              </div>
              {debt.items.length === 0 ? (
                <p className="px-4 py-8 text-center text-ok-700">
                  Căn hộ đã hoàn thành toàn bộ khoản nợ bắt buộc đến kỳ {formatPeriod(debt.throughPeriod)}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr>
                        <th className="bm-th w-10">
                          <span className="sr-only">Chọn</span>
                        </th>
                        <th className="bm-th">Khoản nợ</th>
                        <th className="bm-th hidden sm:table-cell">Kỳ</th>
                        <th className="bm-th hidden text-right sm:table-cell">Còn nợ</th>
                        <th className="bm-th w-36 text-right sm:w-40">Thu lần này</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debt.items.map((item) => {
                        const key = `${item.sourceKind}-${item.sourceId}`;
                        const checked = !!selectedDebts[key];
                        return (
                          <tr key={key}>
                            <td className="bm-td">
                              <input
                                type="checkbox"
                                aria-label={`Thu ${item.label}`}
                                checked={checked}
                                onChange={(e) => setSelectedDebts((p) => ({ ...p, [key]: e.target.checked }))}
                                className="block"
                              />
                            </td>
                            <td className="bm-td sm:min-w-[220px]">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                <span className={`font-medium ${checked ? 'text-ink-900' : 'text-ink-500'}`}>{item.label}</span>
                                <Badge meta={PAYMENT_STATUS_LABELS[item.status]} />
                              </div>
                              <div className="text-[13px] text-ink-500">
                                {SOURCE_KIND_LABELS[item.sourceKind].label}, phải nộp {formatVND(item.amount)}
                                {item.paidAmount > 0 && `, đã nộp ${formatVND(item.paidAmount)}`}
                              </div>
                            </td>
                            <td className="bm-td hidden whitespace-nowrap tabular-nums sm:table-cell">{formatPeriod(item.period)}</td>
                            <td className="bm-td hidden whitespace-nowrap text-right tabular-nums sm:table-cell">{formatVND(item.outstanding)}</td>
                            <td className="bm-td text-right">
                              <input
                                type="number"
                                aria-label={`Số tiền thu ${item.label}`}
                                min={0}
                                max={item.outstanding}
                                step="any"
                                disabled={!checked}
                                value={debtAmounts[key] || ''}
                                onChange={(e) => {
                                  const amount = Math.min(item.outstanding, Math.max(0, Math.floor(Number(e.target.value))));
                                  setDebtAmounts((p) => ({ ...p, [key]: amount }));
                                }}
                                className="bm-input text-right tabular-nums"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="bm-card p-4">
              <h2 className="bm-section-title">Đóng góp tự nguyện</h2>
              {activeCampaigns.length === 0 ? (
                <p className="mt-1 text-ink-500">Hiện không có đợt đóng góp nào đang nhận.</p>
              ) : (
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <Field label="Đợt đóng góp" className="min-w-[220px] flex-1">
                    <select
                      value={pickedCampaign?.id}
                      onChange={(e) => setPickCampaignId(Number(e.target.value))}
                      className="bm-select"
                    >
                      {activeCampaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Số tiền (đồng)" className="w-40">
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      value={pickDonationAmount || ''}
                      onChange={(e) => setPickDonationAmount(Math.max(0, Math.floor(Number(e.target.value))))}
                      className="bm-input text-right tabular-nums"
                    />
                  </Field>
                  <button type="button" onClick={addDonationLine} disabled={pickDonationAmount <= 0} className="bm-btn-secondary">
                    Thêm vào phiếu
                  </button>
                </div>
              )}
              {donations.length > 0 && (
                <ul className="mt-4 divide-y divide-ink-100 border-t border-ink-200">
                  {donations.map((d) => (
                    <li key={d.campaignId} className="flex items-center justify-between gap-3 pt-2.5 [&:not(:last-child)]:pb-2.5">
                      <span className="font-medium text-ink-900">{d.campaignName}</span>
                      <span className="flex shrink-0 items-center gap-2 tabular-nums">
                        {formatVND(d.amount)}
                        <button
                          type="button"
                          onClick={() => setDonations((prev) => prev.filter((x) => x.campaignId !== d.campaignId))}
                          className="bm-row-action-danger"
                        >
                          Bỏ
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </fieldset>

          <section className="bm-card xl:sticky xl:top-20">
            <h2 className="bm-section-title border-b border-ink-200 px-4 py-3">Phiếu thu căn {debt.apartmentCode}</h2>
            <fieldset disabled={frozen} className="space-y-4 p-4">
              <Field label="Người nộp tiền">
                <input
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder="Họ và tên"
                  className="bm-input"
                />
              </Field>
              <div>
                <div className="bm-label">Hình thức</div>
                <Segmented tabs={PAYMENT_METHODS} active={paymentMethod} onChange={setPaymentMethod} />
              </div>
              <Field label="Ghi chú">
                <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="bm-input" />
              </Field>
              {donations.length > 0 && (
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={allowPublicDisclosure}
                    onChange={(e) => setAllowPublicDisclosure(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Người nộp đồng ý nêu tên trên bảng tin đóng góp</span>
                </label>
              )}
            </fieldset>

            <div className="space-y-3 border-t border-ink-200 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-600">Tổng thu, {paymentItems.length} khoản</span>
                <span className="text-2xl font-semibold tabular-nums text-ink-900">{formatVND(totalCollect)}</span>
              </div>

              {submitError && (
                <p role="alert" className="rounded-md bg-bad-50 px-3 py-2.5 text-[13px] leading-relaxed text-bad-800">
                  {submitError}
                </p>
              )}

              {unconfirmed ? (
                <div role="alert" className="space-y-3 rounded-md bg-warn-50 p-3 text-[13px] leading-relaxed text-warn-900">
                  <p>
                    Mất kết nối khi đang gửi, chưa rõ phiếu đã được lập hay chưa. Bấm gửi lại: nếu phiếu đã có, hệ thống trả
                    về đúng phiếu đó, không thu hai lần.
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void sendReceipt(unconfirmed, debt.apartmentCode)}
                    className="bm-btn-primary w-full"
                  >
                    {submitting ? 'Đang gửi lại' : 'Gửi lại phiếu này'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting || totalCollect <= 0}
                  onClick={handleSubmit}
                  className="bm-btn-primary h-10 w-full"
                >
                  {submitting ? 'Đang lập phiếu' : 'Thu tiền và lập phiếu'}
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      <PdfPreviewModal
        open={!!pdfBlob}
        onClose={() => setPdfBlob(null)}
        title={`Phiếu thu ${createdReceipt?.receiptNo ?? ''}, căn ${createdReceipt?.apartmentCode ?? ''}`}
        filename={`${createdReceipt?.receiptNo ?? 'phieu-thu'}.pdf`}
        blob={pdfBlob}
      />
    </div>
  );
};
