import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { billingService } from '@/services/billingService';
import type { RateCategory } from '@/types/api';
import { RATE_CATEGORY_LABELS } from '@/lib/labels';
import { formatDate, formatDateTime, formatVND, todayISO } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from '@/lib/toast';

const createRateSchema = z
  .object({
    category: z.enum(['SERVICE', 'MANAGEMENT', 'MOTORBIKE', 'CAR']),
    unitPrice: z.coerce.number().positive('Đơn giá phải lớn hơn 0'),
    effectiveDate: z.string().min(10, 'Chọn ngày áp dụng'),
    decisionNo: z.string().min(2, 'Nhập số quyết định'),
    note: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.category === 'SERVICE' && (data.unitPrice < 2500 || data.unitPrice > 16500)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['unitPrice'],
        message: 'Phí dịch vụ phải nằm trong ngưỡng 2.500 – 16.500 đ/m²',
      });
    }
    if (data.category === 'MANAGEMENT' && data.unitPrice < 7000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['unitPrice'],
        message: 'Phí quản lý phải tối thiểu 7.000 đ/m²',
      });
    }
  });

type CreateRateForm = z.infer<typeof createRateSchema>;

export const FeeRatesPage: React.FC = () => {
  const qc = useQueryClient();
  const [category, setCategory] = useState<RateCategory | ''>('');
  const [asOf, setAsOf] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: ratesPage, isLoading } = useQuery({
    queryKey: ['fee-rates', { category, asOf, page, size }],
    queryFn: () =>
      billingService.getFeeRates({
        category: category || undefined,
        asOf: asOf || undefined,
        page,
        size,
      }),
  });

  const form = useForm<CreateRateForm>({
    resolver: zodResolver(createRateSchema),
    defaultValues: {
      category: 'SERVICE',
      unitPrice: 8500,
      effectiveDate: todayISO(),
      decisionNo: '',
      note: '',
    },
  });

  const selectedCat = form.watch('category');

  const createMutation = useMutation({
    mutationFn: (values: CreateRateForm) => billingService.createFeeRate(values),
    onSuccess: (created) => {
      toast.success(
        'Đã ban hành đơn giá mới',
        `${RATE_CATEGORY_LABELS[created.category].label}: ${formatVND(created.unitPrice)}`,
      );
      qc.invalidateQueries({ queryKey: ['fee-rates'] });
      setCreateOpen(false);
      form.reset({
        category: 'SERVICE',
        unitPrice: 8500,
        effectiveDate: todayISO(),
        decisionNo: '',
        note: '',
      });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Đơn giá dịch vụ (B01–B02)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý lịch sử đơn giá dịch vụ, quản lý vận hành và gửi xe theo quyết định của Ban Quản trị
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Thêm quyết định giá mới
        </button>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="bm-label">Loại đơn giá</label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as RateCategory | '');
              setPage(0);
            }}
            className="bm-select"
          >
            <option value="">Tất cả loại phí</option>
            {Object.entries(RATE_CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} ({k})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="bm-label">Hiệu lực tại ngày (asOf - tùy chọn)</label>
          <input
            type="date"
            value={asOf}
            onChange={(e) => {
              setAsOf(e.target.value);
              setPage(0);
            }}
            className="bm-input"
          />
        </div>
        {asOf && (
          <div className="flex items-end">
            <button type="button" onClick={() => setAsOf('')} className="bm-btn-secondary text-xs">
              Xem toàn bộ lịch sử
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Loại phí</th>
                <th className="bm-th text-right">Đơn giá</th>
                <th className="bm-th">Đơn vị tính</th>
                <th className="bm-th">Ngày hiệu lực</th>
                <th className="bm-th">Số quyết định</th>
                <th className="bm-th">Ghi chú</th>
                <th className="bm-th">Cập nhật lúc</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="bm-td text-center py-8 text-slate-400">
                    Đang tải bảng đơn giá...
                  </td>
                </tr>
              ) : !ratesPage?.items.length ? (
                <tr>
                  <td colSpan={7} className="bm-td text-center py-8 text-slate-400">
                    Chưa có dữ liệu đơn giá.
                  </td>
                </tr>
              ) : (
                ratesPage.items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="bm-td font-medium text-slate-900">
                      {RATE_CATEGORY_LABELS[r.category].label}
                    </td>
                    <td className="bm-td text-right tabular-nums font-semibold text-indigo-800">
                      {formatVND(r.unitPrice)}
                    </td>
                    <td className="bm-td text-xs text-slate-500">
                      {RATE_CATEGORY_LABELS[r.category].unit}
                    </td>
                    <td className="bm-td tabular-nums font-medium">{formatDate(r.effectiveDate)}</td>
                    <td className="bm-td font-mono text-xs">{r.decisionNo}</td>
                    <td className="bm-td text-xs text-slate-600">{r.note ?? '—'}</td>
                    <td className="bm-td text-xs text-slate-500 tabular-nums">
                      {formatDateTime(r.updatedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {ratesPage && (
          <Pagination
            page={ratesPage.page}
            size={ratesPage.size}
            totalElements={ratesPage.totalElements}
            totalPages={ratesPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Create Rate Modal (B02) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Ban hành quyết định đơn giá mới (B02)"
        subtitle="Ngưỡng quy định: SERVICE (2.500–16.500 đ/m²), MANAGEMENT (≥ 7.000 đ/m²), Xe (> 0 đ/xe)."
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="submit"
              form="create-rate-form"
              disabled={createMutation.isPending}
              className="bm-btn-primary"
            >
              Ban hành đơn giá
            </button>
          </>
        }
      >
        <form
          id="create-rate-form"
          onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="bm-label">Loại phí *</label>
              <select {...form.register('category')} className="bm-select">
                {Object.entries(RATE_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="bm-label">
                Đơn giá ({RATE_CATEGORY_LABELS[selectedCat].unit}) *
              </label>
              <input type="number" {...form.register('unitPrice')} className="bm-input tabular-nums" />
              {form.formState.errors.unitPrice && (
                <p className="text-xs text-rose-600 mt-1">
                  {form.formState.errors.unitPrice.message}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="bm-label">Ngày áp dụng (effectiveDate) *</label>
              <input type="date" {...form.register('effectiveDate')} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Số quyết định *</label>
              <input {...form.register('decisionNo')} className="bm-input" placeholder="05/2026/QĐ-BQT" />
              {form.formState.errors.decisionNo && (
                <p className="text-xs text-rose-600 mt-1">
                  {form.formState.errors.decisionNo.message}
                </p>
              )}
            </div>
          </div>
          <div>
            <label className="bm-label">Ghi chú</label>
            <textarea rows={2} {...form.register('note')} className="bm-input" />
          </div>
        </form>
      </Modal>
    </div>
  );
};
