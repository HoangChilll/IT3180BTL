import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { useRole } from '@/features/staff/RoleContext';
import { canManageResidency } from '@/lib/permissions';
import { residencyApi } from '@/features/residency/api';
import type { ApartmentStatus, ApartmentType } from '@/features/residency/types';
import { APARTMENT_STATUS_LABELS, APARTMENT_TYPE_LABELS } from '@/lib/labels';
import { formatArea } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';

const createApartmentSchema = z.object({
  code: z.string().min(2, 'Vui lòng nhập mã căn hộ (VD: P501)'),
  floor: z.coerce.number().int().min(1, 'Tầng từ 1 đến 30').max(30, 'Tầng từ 1 đến 30'),
  area: z.coerce.number().min(30, 'Diện tích từ 30 đến 250 m²').max(250, 'Diện tích từ 30 đến 250 m²'),
  apartmentType: z.enum(['1PN', '2PN', '3PN', 'Penthouse']),
  status: z.enum(['VACANT', 'OCCUPIED']).optional(),
  notes: z.string().optional(),
});

type CreateApartmentForm = z.infer<typeof createApartmentSchema>;

export const ApartmentsPage: React.FC = () => {
  const qc = useQueryClient();
  const { role } = useRole();
  const [searchParams] = useSearchParams();
  const codeFromUrl = searchParams.get('code') ?? '';
  const [code, setCode] = useState(codeFromUrl);
  const [floor, setFloor] = useState('');
  const [apartmentType, setApartmentType] = useState<ApartmentType | ''>('');
  const [status, setStatus] = useState<ApartmentStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: apartmentsPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['apartments', { code, floor, apartmentType, status, page, size }],
    queryFn: () =>
      residencyApi.getApartments({
        code: code || undefined,
        floor: floor ? Number(floor) : undefined,
        apartmentType: apartmentType || undefined,
        status: status || undefined,
        page,
        size,
      }),
  });

  // Ô tìm trên thanh đầu trang dẫn tới đây kèm mã khi có nhiều căn khớp
  useEffect(() => {
    if (!codeFromUrl) return;
    setCode(codeFromUrl);
    setPage(0);
  }, [codeFromUrl]);

  const form = useForm<CreateApartmentForm>({
    resolver: zodResolver(createApartmentSchema),
    defaultValues: { floor: 1, area: 75, apartmentType: '2PN', status: 'VACANT' },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateApartmentForm) => residencyApi.createApartment(values),
    onSuccess: (created) => {
      toast.success('Tạo căn hộ thành công', `Đã thêm căn hộ ${created.code}.`);
      qc.invalidateQueries({ queryKey: ['apartments'] });
      setCreateOpen(false);
      form.reset({ floor: 1, area: 75, apartmentType: '2PN', status: 'VACANT' });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Căn hộ</h1>
          <p className="bm-page-subtitle">
            Mở một căn để xem hồ sơ, sổ hộ khẩu và người đại diện thanh toán.
          </p>
        </div>
        {canManageResidency(role) && (
          <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
            <Plus className="h-4 w-4" />
            Thêm căn hộ
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-ink-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo mã căn, ví dụ P501"
            className="bm-input pl-9"
          />
        </div>
        <input
          type="number"
          min={1}
          max={30}
          value={floor}
          onChange={(e) => {
            setFloor(e.target.value);
            setPage(0);
          }}
          placeholder="Tầng (1–30)"
          className="bm-input"
        />
        <select
          value={apartmentType}
          onChange={(e) => {
            setApartmentType(e.target.value as ApartmentType | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả loại căn</option>
          <option value="1PN">1 phòng ngủ</option>
          <option value="2PN">2 phòng ngủ</option>
          <option value="3PN">3 phòng ngủ</option>
          <option value="Penthouse">Penthouse</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ApartmentStatus | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="OCCUPIED">Đang ở</option>
          <option value="VACANT">Đang trống</option>
        </select>
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Mã căn hộ</th>
                <th className="bm-th">Tầng</th>
                <th className="bm-th">Loại căn</th>
                <th className="bm-th text-right">Diện tích</th>
                <th className="bm-th">Người đại diện</th>
                <th className="bm-th text-right">Nhân khẩu</th>
                <th className="bm-th">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {!apartmentsPage?.items.length ? (
                <TableStatus colSpan={7} loading={isLoading} error={isError} empty="Không tìm thấy căn hộ nào." onRetry={refetch} />
              ) : (
                apartmentsPage.items.map((apt) => (
                  <tr key={apt.id}>
                    <td className="bm-td">
                      <Link to={`/residency/apartments/${apt.id}`} className="bm-link font-semibold">
                        {apt.code}
                      </Link>
                    </td>
                    <td className="bm-td tabular-nums">Tầng {apt.floor}</td>
                    <td className="bm-td">{APARTMENT_TYPE_LABELS[apt.apartmentType]}</td>
                    <td className="bm-td text-right tabular-nums font-medium">{formatArea(apt.area)}</td>
                    <td className="bm-td">
                      {apt.representativeName ?? <span className="text-ink-400">Chưa có</span>}
                    </td>
                    <td className="bm-td text-right tabular-nums">{apt.residentCount}</td>
                    <td className="bm-td">
                      <Badge meta={APARTMENT_STATUS_LABELS[apt.status]} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {apartmentsPage && (
          <Pagination
            page={apartmentsPage.page}
            size={apartmentsPage.size}
            totalElements={apartmentsPage.totalElements}
            totalPages={apartmentsPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Create Apartment Modal (A09) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Thêm căn hộ mới"
        subtitle="Tầng từ 1 đến 30, diện tích từ 30 đến 250 m²."
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="submit"
              form="create-apt-form"
              disabled={createMutation.isPending}
              className="bm-btn-primary"
            >
              {createMutation.isPending ? 'Đang lưu...' : 'Tạo căn hộ'}
            </button>
          </>
        }
      >
        <form
          id="create-apt-form"
          onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Mã căn hộ *">
              <input {...form.register('code')} className="bm-input" placeholder="A-1402" />
              {form.formState.errors.code && (
                <p className="bm-field-error">{form.formState.errors.code.message}</p>
              )}
            </Field>
            <Field label="Tầng (1–30) *">
              <input type="number" {...form.register('floor')} className="bm-input" />
              {form.formState.errors.floor && (
                <p className="bm-field-error">{form.formState.errors.floor.message}</p>
              )}
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Field label="Diện tích (m²) *">
              <input type="number" step="0.1" {...form.register('area')} className="bm-input" />
              {form.formState.errors.area && (
                <p className="bm-field-error">{form.formState.errors.area.message}</p>
              )}
            </Field>
            <Field label="Loại căn *">
              <select {...form.register('apartmentType')} className="bm-select">
                <option value="1PN">1PN</option>
                <option value="2PN">2PN</option>
                <option value="3PN">3PN</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </Field>
            <Field label="Trạng thái">
              <select {...form.register('status')} className="bm-select">
                <option value="VACANT">Đang trống</option>
                <option value="OCCUPIED">Đang ở</option>
              </select>
            </Field>
          </div>
          <Field label="Ghi chú">
            <textarea rows={2} {...form.register('notes')} className="bm-input" />
          </Field>
        </form>
      </Modal>
    </div>
  );
};
