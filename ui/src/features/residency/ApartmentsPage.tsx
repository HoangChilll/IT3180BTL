import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, ChevronRight, Plus, Search, Users } from 'lucide-react';
import { useRole } from '@/features/staff/RoleContext';
import { canManageResidency } from '@/lib/permissions';
import { residencyApi } from '@/features/residency/api';
import type { ApartmentStatus, ApartmentType } from '@/features/residency/types';
import { APARTMENT_STATUS_LABELS, APARTMENT_TYPE_LABELS } from '@/lib/labels';
import { formatArea } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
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
  const [code, setCode] = useState('');
  const [floor, setFloor] = useState('');
  const [apartmentType, setApartmentType] = useState<ApartmentType | ''>('');
  const [status, setStatus] = useState<ApartmentStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: apartmentsPage, isLoading } = useQuery({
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
          <h1 className="bm-page-title">Quản lý Căn hộ</h1>
          <p className="bm-page-subtitle">
            Danh sách căn hộ toàn tòa nhà, sổ hộ khẩu và người đại diện thanh toán
          </p>
        </div>
        {canManageResidency(role) && (
          <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
            <Plus className="h-4 w-4" />
            Thêm căn hộ mới
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
          <option value="1PN">1PN · 1 Phòng ngủ</option>
          <option value="2PN">2PN · 2 Phòng ngủ</option>
          <option value="3PN">3PN · 3 Phòng ngủ</option>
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
                <th className="bm-th text-center">Nhân khẩu</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="bm-td text-center py-8 text-slate-400">
                    Đang tải danh sách căn hộ...
                  </td>
                </tr>
              ) : !apartmentsPage?.items.length ? (
                <tr>
                  <td colSpan={8} className="bm-td text-center py-8 text-slate-400">
                    Không tìm thấy căn hộ nào.
                  </td>
                </tr>
              ) : (
                apartmentsPage.items.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/70">
                    <td className="bm-td">
                      <Link
                        to={`/residency/apartments/${apt.id}`}
                        className="inline-flex items-center gap-2 font-semibold text-indigo-800 hover:underline"
                      >
                        <Building2 className="h-4 w-4 text-indigo-500" />
                        {apt.code}
                      </Link>
                    </td>
                    <td className="bm-td tabular-nums">Tầng {apt.floor}</td>
                    <td className="bm-td">{APARTMENT_TYPE_LABELS[apt.apartmentType]}</td>
                    <td className="bm-td text-right tabular-nums font-medium">{formatArea(apt.area)}</td>
                    <td className="bm-td">
                      {apt.representativeName ?? <span className="text-slate-400 italic">Chưa có</span>}
                    </td>
                    <td className="bm-td text-center">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
                        <Users className="h-3 w-3 text-slate-500" />
                        {apt.residentCount}
                      </span>
                    </td>
                    <td className="bm-td">
                      <Badge meta={APARTMENT_STATUS_LABELS[apt.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <Link
                        to={`/residency/apartments/${apt.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                      >
                        Mở hồ sơ
                        <ChevronRight className="h-4 w-4" />
                      </Link>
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
        subtitle="Tầng từ 1 đến 30, diện tích từ 30 đến 250 m². Mặc định trạng thái VACANT."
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
            <div>
              <label className="bm-label">Mã căn hộ *</label>
              <input {...form.register('code')} className="bm-input" placeholder="A-1402" />
              {form.formState.errors.code && (
                <p className="text-xs text-rose-600 mt-1">{form.formState.errors.code.message}</p>
              )}
            </div>
            <div>
              <label className="bm-label">Tầng (1–30) *</label>
              <input type="number" {...form.register('floor')} className="bm-input" />
              {form.formState.errors.floor && (
                <p className="text-xs text-rose-600 mt-1">{form.formState.errors.floor.message}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="bm-label">Diện tích (m²) *</label>
              <input type="number" step="0.1" {...form.register('area')} className="bm-input" />
              {form.formState.errors.area && (
                <p className="text-xs text-rose-600 mt-1">{form.formState.errors.area.message}</p>
              )}
            </div>
            <div>
              <label className="bm-label">Loại căn *</label>
              <select {...form.register('apartmentType')} className="bm-select">
                <option value="1PN">1PN</option>
                <option value="2PN">2PN</option>
                <option value="3PN">3PN</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>
            <div>
              <label className="bm-label">Trạng thái</label>
              <select {...form.register('status')} className="bm-select">
                <option value="VACANT">Đang trống</option>
                <option value="OCCUPIED">Đang ở</option>
              </select>
            </div>
          </div>
          <div>
            <label className="bm-label">Ghi chú</label>
            <textarea rows={2} {...form.register('notes')} className="bm-input" />
          </div>
        </form>
      </Modal>
    </div>
  );
};
