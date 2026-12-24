import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { residencyApi } from '@/features/residency/api';
import type { Gender, ResidencyStatus, ResidentDetail, ResidentRow } from '@/features/residency/types';
import { GENDER_LABELS, RELATIONSHIP_LABELS, RESIDENCY_STATUS_LABELS } from '@/lib/labels';
import { formatDate, normalizeCCCD } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { useApartments } from '@/features/residency/useDirectory';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';
import { runReported } from '@/lib/withMock';

export const ResidentsPage: React.FC = () => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [apartmentId, setApartmentId] = useState('');
  const [residencyStatus, setResidencyStatus] = useState<ResidencyStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [editing, setEditing] = useState<ResidentDetail | null>(null);
  const [fullName, setFullName] = useState('');
  const [cccd, setCccd] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<Gender>('MALE');
  const [phone, setPhone] = useState('');
  const [occupation, setOccupation] = useState('');

  const { codeById: aptMap } = useApartments();

  const { data: residentsPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['residents', { q, apartmentId, residencyStatus, page, size }],
    queryFn: () =>
      residencyApi.getResidents({
        q: q || undefined,
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        residencyStatus: residencyStatus || undefined,
        page,
        size,
      }),
  });

  const openEdit = (row: ResidentRow) =>
    runReported(async () => {
      const detail = await residencyApi.getResidentDetail(row.id);
      setEditing(detail);
      setFullName(detail.fullName);
      setCccd(detail.cccd);
      setDob(detail.dob);
      setGender(detail.gender);
      setPhone(detail.phone ?? '');
      setOccupation(detail.occupation ?? '');
    });

  const updateMutation = useMutation({
    mutationFn: () =>
      residencyApi.updateResident(editing!.id, {
        fullName: fullName.trim(),
        cccd: normalizeCCCD(cccd),
        dob,
        gender,
        phone: phone.trim() || null,
        occupation: occupation.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Đã cập nhật hồ sơ cư dân');
      for (const key of ['residents', 'household-book', 'residency-roster']) {
        qc.invalidateQueries({ queryKey: [key] });
      }
      setEditing(null);
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="bm-page-title">Cư dân</h1>
        <p className="bm-page-subtitle">
          Hồ sơ nhân khẩu đang và đã từng ở tòa nhà. Thêm người mới từ sổ hộ khẩu của căn hộ.
        </p>
      </div>

      {/* Filters */}
      <div className="bm-filters md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="h-4 w-4 text-ink-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo họ tên hoặc số CCCD"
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
        <select
          value={residencyStatus}
          onChange={(e) => {
            setResidencyStatus(e.target.value as ResidencyStatus | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả trạng thái cư trú</option>
          <option value="PERMANENT">Thường trú</option>
          <option value="TEMPORARY">Tạm trú</option>
          <option value="ABSENT">Tạm vắng</option>
          <option value="MOVED_OUT">Đã chuyển đi</option>
        </select>
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Họ và tên</th>
                <th className="bm-th">Số CCCD</th>
                <th className="bm-th">Căn hộ</th>
                <th className="bm-th">Ngày sinh</th>
                <th className="bm-th">Giới tính</th>
                <th className="bm-th">Quan hệ</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!residentsPage?.items.length ? (
                <TableStatus colSpan={8} loading={isLoading} error={isError} empty="Không có cư dân nào khớp bộ lọc." onRetry={refetch} />
              ) : (
                residentsPage.items.map((r) => (
                  <tr key={r.id}>
                    <td className="bm-td font-medium text-ink-900">{r.fullName}</td>
                    <td className="bm-td tabular-nums text-ink-700">{r.cccd}</td>
                    <td className="bm-td font-semibold">
                      {aptMap.get(r.apartmentId) ?? `#${r.apartmentId}`}
                    </td>
                    <td className="bm-td tabular-nums">{formatDate(r.dob)}</td>
                    <td className="bm-td">{GENDER_LABELS[r.gender]}</td>
                    <td className="bm-td">{RELATIONSHIP_LABELS[r.relationship]}</td>
                    <td className="bm-td">
                      <Badge meta={RESIDENCY_STATUS_LABELS[r.residencyStatus]} />
                    </td>
                    <td className="bm-td text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="bm-row-action"
                      >
                        Xem và sửa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {residentsPage && (
          <Pagination
            page={residentsPage.page}
            size={residentsPage.size}
            totalElements={residentsPage.totalElements}
            totalPages={residentsPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Edit Resident Modal (A19 / A21) */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Hồ sơ cư dân ${editing?.fullName ?? ''}`}
       
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending || !fullName.trim() || cccd.length !== 12 || !dob}
              onClick={() => updateMutation.mutate()}
              className="bm-btn-primary"
            >
              Lưu hồ sơ
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Họ và tên *">
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Số CCCD (12 chữ số) *">
            <input
              value={cccd}
              onChange={(e) => setCccd(normalizeCCCD(e.target.value))}
              className="bm-input tabular-nums"
            />
          </Field>
          <Field label="Ngày sinh *">
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Giới tính *">
            <select value={gender} onChange={(e) => setGender(e.target.value as Gender)} className="bm-select">
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
          </Field>
          <Field label="Số điện thoại">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Nghề nghiệp">
            <input value={occupation} onChange={(e) => setOccupation(e.target.value)} className="bm-input" />
          </Field>
        </div>
      </Modal>
    </div>
  );
};
