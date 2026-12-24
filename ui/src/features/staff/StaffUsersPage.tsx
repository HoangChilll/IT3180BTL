import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { useRole } from '@/features/staff/RoleContext';
import { ResetPasswordModal } from '@/features/staff/ResetPasswordModal';
import { staffApi } from '@/features/staff/api';
import type { AccountStatus, RoleCode, StaffDetail, StaffRow } from '@/features/staff/types';
import { ACCOUNT_STATUS_LABELS, ROLE_LABELS } from '@/lib/labels';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';

const createStaffSchema = z.object({
  username: z.string().min(3, 'Tên đăng nhập tối thiểu 3 ký tự'),
  initialPassword: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .regex(/[A-Za-z]/, 'Mật khẩu phải chứa ít nhất 1 chữ cái')
    .regex(/[0-9]/, 'Mật khẩu phải chứa ít nhất 1 chữ số'),
  fullName: z.string().min(2, 'Vui lòng nhập họ tên'),
  roleCode: z.enum(['ADMIN', 'ACCOUNTANT', 'CASHIER', 'RESIDENT_OFFICER']),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  phone: z.string().optional(),
});

const editStaffSchema = z.object({
  fullName: z.string().min(2, 'Vui lòng nhập họ tên'),
  roleCode: z.enum(['ADMIN', 'ACCOUNTANT', 'CASHIER', 'RESIDENT_OFFICER']),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  phone: z.string().optional(),
});

type CreateStaffForm = z.infer<typeof createStaffSchema>;
type EditStaffForm = z.infer<typeof editStaffSchema>;

export const StaffUsersPage: React.FC = () => {
  const qc = useQueryClient();
  const { session } = useRole();
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleCode | ''>('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffDetail | null>(null);
  const [statusTarget, setStatusTarget] = useState<StaffRow | null>(null);
  const [nextStatus, setNextStatus] = useState<AccountStatus>('LOCKED');
  const [lockReason, setLockReason] = useState('');
  const [resetTarget, setResetTarget] = useState<StaffRow | null>(null);

  // A01 · Danh mục vai trò
  const { data: roles = [] } = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => staffApi.getRoles(),
  });

  // A02 · Danh sách tài khoản cán bộ
  const { data: staffPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', { q, roleFilter, statusFilter, page, size }],
    queryFn: () =>
      staffApi.getStaffList({
        q: q || undefined,
        roleCode: roleFilter || undefined,
        status: statusFilter || undefined,
        page,
        size,
      }),
  });

  const createForm = useForm<CreateStaffForm>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: { roleCode: 'ACCOUNTANT' },
  });

  const editForm = useForm<EditStaffForm>({
    resolver: zodResolver(editStaffSchema),
  });

  // A04 · Tạo tài khoản
  const createMutation = useMutation({
    mutationFn: (values: CreateStaffForm) =>
      staffApi.createStaff({
        username: values.username.trim(),
        initialPassword: values.initialPassword,
        fullName: values.fullName.trim(),
        roleCode: values.roleCode,
        email: values.email?.trim() || undefined,
        phone: values.phone?.trim() || undefined,
      }),
    onSuccess: (created) => {
      toast.success('Tạo tài khoản thành công', `Đã cấp tài khoản ${created.username}.`);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      setCreateOpen(false);
      createForm.reset({ roleCode: 'ACCOUNTANT' });
    },
  });

  // A05 · Sửa tài khoản
  const editMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: EditStaffForm }) =>
      staffApi.updateStaff(id, {
        fullName: values.fullName.trim(),
        roleCode: values.roleCode,
        email: values.email?.trim() || null,
        phone: values.phone?.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Cập nhật thành công', 'Đã lưu thông tin tài khoản cán bộ.');
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      setEditingStaff(null);
    },
  });

  // A06 · Khóa / mở khóa tài khoản
  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }: { id: number; status: AccountStatus; reason?: string }) =>
      staffApi.updateStaffStatus(id, {
        status,
        reason: status === 'LOCKED' ? reason : undefined,
      }),
    onSuccess: (_, vars) => {
      toast.success(
        vars.status === 'LOCKED' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản',
      );
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      setStatusTarget(null);
      setLockReason('');
    },
  });

  const openEditModal = async (row: StaffRow) => {
    const detail = await staffApi.getStaffDetail(row.id).catch(() => null);
    if (!detail) return;
    setEditingStaff(detail);
    editForm.reset({
      fullName: detail.fullName,
      roleCode: detail.roleCode,
      email: detail.email ?? '',
      phone: detail.phone ?? '',
    });
  };

  const openStatusDialog = (row: StaffRow) => {
    setStatusTarget(row);
    setNextStatus(row.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE');
    setLockReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Tài khoản cán bộ</h1>
          <p className="bm-page-subtitle">
            Ai được đăng nhập và mỗi người làm được việc gì.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Tạo tài khoản
        </button>
      </div>

      {/* Filters */}
      <div className="bm-filters md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="h-4 w-4 text-ink-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo tên đăng nhập hoặc họ tên"
            className="bm-input pl-9"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as RoleCode | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả vai trò</option>
          {roles.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as AccountStatus | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đã khóa</option>
        </select>
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Tên đăng nhập</th>
                <th className="bm-th">Họ và tên</th>
                <th className="bm-th">Vai trò</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!staffPage?.items.length ? (
                <TableStatus colSpan={5} loading={isLoading} error={isError} empty="Không có tài khoản nào phù hợp bộ lọc." onRetry={refetch} />
              ) : (
                staffPage.items.map((row) => (
                  <tr key={row.id}>
                    <td className="bm-td tabular-nums font-semibold">
                      {row.username}
                    </td>
                    <td className="bm-td font-medium text-ink-900">{row.fullName}</td>
                    <td className="bm-td">
                      <Badge meta={ROLE_LABELS[row.roleCode]} />
                    </td>
                    <td className="bm-td">
                      <Badge meta={ACCOUNT_STATUS_LABELS[row.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          className="bm-row-action"
                        >
                          Sửa
                        </button>
                        {row.username !== session?.username && (
                          <button
                            type="button"
                            onClick={() => setResetTarget(row)}
                            className="bm-row-action"
                          >
                            Đặt lại mật khẩu
                          </button>
                        )}
                        {row.username !== session?.username && (
                          <button
                            type="button"
                            onClick={() => openStatusDialog(row)}
                            className={row.status === 'ACTIVE' ? 'bm-row-action-danger' : 'bm-row-action'}
                          >
                            {row.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {staffPage && (
          <Pagination
            page={staffPage.page}
            size={staffPage.size}
            totalElements={staffPage.totalElements}
            totalPages={staffPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Modal Tạo tài khoản (A04) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo tài khoản cán bộ mới"
        subtitle="Người được cấp đăng nhập được ngay bằng mật khẩu ban đầu."
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="submit"
              form="create-staff-form"
              disabled={createMutation.isPending}
              className="bm-btn-primary"
            >
              {createMutation.isPending ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </>
        }
      >
        <form
          id="create-staff-form"
          onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Tên đăng nhập *">
              <input {...createForm.register('username')} className="bm-input" placeholder="kt.nguyena" />
              {createForm.formState.errors.username && (
                <p className="bm-field-error">
                  {createForm.formState.errors.username.message}
                </p>
              )}
            </Field>
            <Field label="Mật khẩu ban đầu *">
              <input
                type="password"
                {...createForm.register('initialPassword')}
                className="bm-input"
                placeholder="Ít nhất 8 ký tự gồm chữ và số"
              />
              {createForm.formState.errors.initialPassword && (
                <p className="bm-field-error">
                  {createForm.formState.errors.initialPassword.message}
                </p>
              )}
            </Field>
          </div>
          <Field label="Họ và tên *">
            <input {...createForm.register('fullName')} className="bm-input" placeholder="Nguyễn Văn A" />
            {createForm.formState.errors.fullName && (
              <p className="bm-field-error">
                {createForm.formState.errors.fullName.message}
              </p>
            )}
          </Field>
          <Field label="Vai trò *">
            <select {...createForm.register('roleCode')} className="bm-select">
              {roles.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Email">
              <input {...createForm.register('email')} className="bm-input" placeholder="email@bluemoon.vn" />
              {createForm.formState.errors.email && (
                <p className="bm-field-error">
                  {createForm.formState.errors.email.message}
                </p>
              )}
            </Field>
            <Field label="Số điện thoại">
              <input {...createForm.register('phone')} className="bm-input" placeholder="0901234567" />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Modal Sửa tài khoản (A05) */}
      <Modal
        open={!!editingStaff}
        onClose={() => setEditingStaff(null)}
        title={`Sửa tài khoản ${editingStaff?.username ?? ''}`}
        footer={
          <>
            <button type="button" onClick={() => setEditingStaff(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="submit"
              form="edit-staff-form"
              disabled={editMutation.isPending}
              className="bm-btn-primary"
            >
              {editMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </>
        }
      >
        <form
          id="edit-staff-form"
          onSubmit={editForm.handleSubmit((values) => {
            if (editingStaff) editMutation.mutate({ id: editingStaff.id, values });
          })}
          className="space-y-3.5"
        >
          <Field label="Họ và tên *">
            <input {...editForm.register('fullName')} className="bm-input" />
              {editForm.formState.errors.fullName && (
                <p className="bm-field-error">{editForm.formState.errors.fullName.message}</p>
              )}
          </Field>
          <Field label="Vai trò *">
            <select {...editForm.register('roleCode')} className="bm-select">
              {roles.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Email">
              <input {...editForm.register('email')} className="bm-input" />
              {editForm.formState.errors.email && (
                <p className="bm-field-error">{editForm.formState.errors.email.message}</p>
              )}
            </Field>
            <Field label="Số điện thoại">
              <input {...editForm.register('phone')} className="bm-input" />
            </Field>
          </div>
          {editingStaff?.lockedReason && (
            <div className="rounded-lg bg-bad-50 border border-bad-200 p-3 text-xs text-bad-800">
              <span className="font-semibold">Lý do khóa hiện tại:</span> {editingStaff.lockedReason}
            </div>
          )}
        </form>
      </Modal>

      <ResetPasswordModal staff={resetTarget} onClose={() => setResetTarget(null)} />

      {/* Hộp thoại Khóa / Mở khóa tài khoản (A06) */}
      <Modal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={
          nextStatus === 'LOCKED'
            ? `Khóa tài khoản ${statusTarget?.username}`
            : `Mở khóa tài khoản ${statusTarget?.username}`
        }
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setStatusTarget(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={statusMutation.isPending || (nextStatus === 'LOCKED' && !lockReason.trim())}
              onClick={() => {
                if (!statusTarget) return;
                statusMutation.mutate({
                  id: statusTarget.id,
                  status: nextStatus,
                  reason: nextStatus === 'LOCKED' ? lockReason.trim() : undefined,
                });
              }}
              className={nextStatus === 'LOCKED' ? 'bm-btn-danger' : 'bm-btn-primary'}
            >
              {nextStatus === 'LOCKED' ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {nextStatus === 'LOCKED' ? (
            <Field label="Lý do khóa hành chính *">
              <textarea
                rows={3}
                value={lockReason}
                onChange={(e) => setLockReason(e.target.value)}
                className="bm-input"
                placeholder="Ví dụ: nghỉ việc theo quyết định số 12"
              />
              {!lockReason.trim() && (
                <p className="bm-field-error">Bắt buộc nhập lý do khi khóa tài khoản.</p>
              )}
            </Field>
          ) : (
            <p className="text-ink-700">
              Cán bộ đăng nhập lại được ngay. Lý do khóa trước đó sẽ được xóa.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};
