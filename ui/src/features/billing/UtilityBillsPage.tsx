import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Plus } from 'lucide-react';
import { vehicleUtilityApi } from '@/features/billing/api';
import type { PaymentStatus, UtilityDetail, UtilityType } from '@/features/billing/types';
import { PAYMENT_STATUS_LABELS, UTILITY_TYPE_LABELS } from '@/lib/labels';
import { currentYearMonth, formatPeriod, formatVND } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { useApartments } from '@/features/residency/useDirectory';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';

export const UtilityBillsPage: React.FC = () => {
  const qc = useQueryClient();
  const [utilityType, setUtilityType] = useState<UtilityType | ''>('');
  const [provider, setProvider] = useState('');
  const [period, setPeriod] = useState(currentYearMonth());
  const [status, setStatus] = useState<PaymentStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  // Create modal (V2-B06)
  const [createOpen, setCreateOpen] = useState(false);
  const [cAptId, setCAptId] = useState(0);
  const [cPeriod, setCPeriod] = useState(currentYearMonth());
  const [cType, setCType] = useState<UtilityType>('ELECTRICITY');
  const [cProvider, setCProvider] = useState('EVN Hà Nội');
  const [cAmount, setCAmount] = useState<number>(500000);
  const [cNote, setCNote] = useState('');

  // Edit modal (V2-B08)
  const [editing, setEditing] = useState<UtilityDetail | null>(null);
  const [eProvider, setEProvider] = useState('');
  const [eAmount, setEAmount] = useState<number>(0);
  const [eNote, setENote] = useState('');

  const { codeById: aptMap } = useApartments();

  const { data: utilitiesPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['utility-bills', { utilityType, provider, period, status, page, size }],
    queryFn: () =>
      vehicleUtilityApi.getUtilityBills({
        utilityType: utilityType || undefined,
        provider: provider || undefined,
        period: period || undefined,
        status: status || undefined,
        page,
        size,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      vehicleUtilityApi.createUtilityBill({
        apartmentId: cAptId,
        period: cPeriod,
        utilityType: cType,
        provider: cProvider.trim(),
        amount: Number(cAmount),
        note: cNote.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Đã nhập hóa đơn thu hộ mới');
      qc.invalidateQueries({ queryKey: ['utility-bills'] });
      setCreateOpen(false);
      setCNote('');
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      const locked = (editing?.paidAmount ?? 0) > 0;
      return vehicleUtilityApi.updateUtilityBill(
        editing!.id,
        locked
          ? { note: eNote.trim() || null }
          : {
              provider: eProvider.trim(),
              amount: Number(eAmount),
              note: eNote.trim() || null,
            },
      );
    },
    onSuccess: () => {
      toast.success('Đã cập nhật hóa đơn thu hộ');
      qc.invalidateQueries({ queryKey: ['utility-bills'] });
      setEditing(null);
    },
  });

  const openEdit = (u: UtilityDetail) => {
    setEditing(u);
    setEProvider(u.provider);
    setEAmount(u.amount);
    setENote(u.note ?? '');
  };

  const isLockedFields = (editing?.paidAmount ?? 0) > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">
            Hóa đơn thu hộ
          </h1>
          <p className="bm-page-subtitle">
            Tiền điện, nước và Internet thu hộ nhà cung cấp. Hóa đơn đã thu tiền thì chỉ sửa được ghi chú.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Nhập hóa đơn thu hộ
        </button>
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          value={utilityType}
          onChange={(e) => {
            setUtilityType(e.target.value as UtilityType | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả tiện ích</option>
          <option value="ELECTRICITY">Tiền điện</option>
          <option value="WATER">Tiền nước</option>
          <option value="INTERNET">Internet</option>
        </select>
        <input
          value={provider}
          onChange={(e) => {
            setProvider(e.target.value);
            setPage(0);
          }}
          placeholder="Nhà cung cấp, ví dụ EVN"
          className="bm-input"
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

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Căn hộ</th>
                <th className="bm-th">Kỳ</th>
                <th className="bm-th">Tiện ích</th>
                <th className="bm-th">Nhà cung cấp</th>
                <th className="bm-th text-right">Phải trả</th>
                <th className="bm-th text-right">Đã trả</th>
                <th className="bm-th text-right">Còn nợ</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!utilitiesPage?.items.length ? (
                <TableStatus colSpan={9} loading={isLoading} error={isError} empty="Không có hóa đơn thu hộ nào." onRetry={refetch} />
              ) : (
                utilitiesPage.items.map((u) => (
                  <tr key={u.id}>
                    <td className="bm-td font-semibold">
                      {aptMap.get(u.apartmentId) ?? `#${u.apartmentId}`}
                    </td>
                    <td className="bm-td tabular-nums">{formatPeriod(u.period)}</td>
                    <td className="bm-td">
                      <Badge meta={UTILITY_TYPE_LABELS[u.utilityType]} />
                    </td>
                    <td className="bm-td">
                      <div className="font-medium text-ink-900">{u.provider}</div>
                      {u.note && <div className="text-xs text-ink-500">{u.note}</div>}
                    </td>
                    <td className="bm-td text-right tabular-nums">{formatVND(u.amount)}</td>
                    <td className="bm-td text-right tabular-nums">
                      {formatVND(u.paidAmount)}
                    </td>
                    <td className="bm-td text-right tabular-nums font-semibold">
                      {formatVND(u.outstanding)}
                    </td>
                    <td className="bm-td">
                      <Badge meta={PAYMENT_STATUS_LABELS[u.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="bm-row-action"
                      >
                        Sửa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {utilitiesPage && (
          <Pagination
            page={utilitiesPage.page}
            size={utilitiesPage.size}
            totalElements={utilitiesPage.totalElements}
            totalPages={utilitiesPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Create Utility Bill Modal (V2-B06) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nhập hóa đơn thu hộ mới"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={createMutation.isPending || !cAptId || !cProvider.trim() || !cPeriod || cAmount <= 0}
              onClick={() => createMutation.mutate()}
              className="bm-btn-primary"
            >
              Lưu hóa đơn
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Căn hộ *">
              <ApartmentSelect value={cAptId} onChange={setCAptId} />
            </Field>
            <Field label="Kỳ hóa đơn *">
              <input type="month" value={cPeriod} onChange={(e) => setCPeriod(e.target.value)} className="bm-input" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Loại tiện ích *">
              <select value={cType} onChange={(e) => setCType(e.target.value as UtilityType)} className="bm-select">
                <option value="ELECTRICITY">Tiền điện</option>
                <option value="WATER">Tiền nước</option>
                <option value="INTERNET">Internet</option>
              </select>
            </Field>
            <Field label="Nhà cung cấp *">
              <input value={cProvider} onChange={(e) => setCProvider(e.target.value)} className="bm-input" />
            </Field>
          </div>
          <Field label="Số tiền hóa đơn (VNĐ) *">
            <input
              type="number"
              min={1000}
              step={1000}
              value={cAmount}
              onChange={(e) => setCAmount(Number(e.target.value))}
              className="bm-input tabular-nums"
            />
          </Field>
          <Field label="Ghi chú (chỉ số công tơ / gói cước)">
            <textarea rows={2} value={cNote} onChange={(e) => setCNote(e.target.value)} className="bm-input" />
          </Field>
        </div>
      </Modal>

      {/* Edit Utility Bill Modal (V2-B08) */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Sửa hóa đơn thu hộ căn ${editing ? aptMap.get(editing.apartmentId) : ''}`}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending || (!isLockedFields && (!eProvider.trim() || eAmount <= 0))}
              onClick={() => updateMutation.mutate()}
              className="bm-btn-primary"
            >
              Lưu thay đổi
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          {isLockedFields && (
            <div className="flex items-start gap-2.5 rounded-md border border-warn-200 bg-warn-50 p-3 text-xs text-warn-900">
              <Lock className="h-4 w-4 text-warn-700 shrink-0 mt-0.5" />
              <div>
                Hóa đơn này đã thu{' '}
                <strong>{formatVND(editing?.paidAmount)}</strong> nên chỉ sửa được ghi chú.
              </div>
            </div>
          )}
          <Field label="Nhà cung cấp">
            <input
              value={eProvider}
              onChange={(e) => setEProvider(e.target.value)}
              disabled={isLockedFields}
              className="bm-input"
            />
          </Field>
          <Field label="Số tiền hóa đơn (VNĐ)">
            <input
              type="number"
              value={eAmount}
              onChange={(e) => setEAmount(Number(e.target.value))}
              disabled={isLockedFields}
              className="bm-input tabular-nums"
            />
          </Field>
          <Field label="Ghi chú">
            <textarea rows={2} value={eNote} onChange={(e) => setENote(e.target.value)} className="bm-input" />
          </Field>
        </div>
      </Modal>
    </div>
  );
};
