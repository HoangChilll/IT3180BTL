import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Search } from 'lucide-react';
import { residencyService } from '@/services/residencyService';
import type { Gender, ResidencyStatus, ResidentDetail, ResidentRow } from '@/types/api';
import { GENDER_LABELS, RELATIONSHIP_LABELS, RESIDENCY_STATUS_LABELS } from '@/lib/labels';
import { formatDate, normalizeCCCD } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from '@/lib/toast';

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

  const { data: apartmentsPage } = useQuery({
    queryKey: ['apartments', 'select-list'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
  });

  const aptMap = new Map((apartmentsPage?.items ?? []).map((a) => [a.id, a.code]));

  const { data: residentsPage, isLoading } = useQuery({
    queryKey: ['residents', { q, apartmentId, residencyStatus, page, size }],
    queryFn: () =>
      residencyService.getResidents({
        q: q || undefined,
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        residencyStatus: residencyStatus || undefined,
        page,
        size,
      }),
  });

  const openEdit = async (row: ResidentRow) => {
    const detail = await residencyService.getResidentDetail(row.id);
    setEditing(detail);
    setFullName(detail.fullName);
    setCccd(detail.cccd);
    setDob(detail.dob);
    setGender(detail.gender);
    setPhone(detail.phone ?? '');
    setOccupation(detail.occupation ?? '');
  };

  const updateMutation = useMutation({
    mutationFn: () =>
      residencyService.updateResident(editing!.id, {
        fullName: fullName.trim(),
        cccd: normalizeCCCD(cccd),
        dob,
        gender,
        phone: phone.trim() || null,
        occupation: occupation.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Đã cập nhật hồ sơ cư dân');
      qc.invalidateQueries({ queryKey: ['residents'] });
      setEditing(null);
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Hồ sơ Cư dân</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Tra cứu nhân khẩu theo họ tên, số CCCD 12 chữ số, căn hộ và trạng thái cư trú (A18–A19, A21)
        </p>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo họ tên hoặc số CCCD (12 chữ số)..."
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
              {a.code} (Tầng {a.floor})
            </option>
          ))}
        </select>
        <select
          value={residencyStatus}
          onChange={(e) => {
            setResidencyStatus(e.target.value as ResidencyStatus | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả trạng thái cư trú</option>
          <option value="PERMANENT">Thường trú (PERMANENT)</option>
          <option value="TEMPORARY">Tạm trú (TEMPORARY)</option>
          <option value="ABSENT">Tạm vắng (ABSENT)</option>
          <option value="MOVED_OUT">Đã chuyển đi (MOVED_OUT)</option>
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
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="bm-td text-center py-8 text-slate-400">
                    Đang tải danh sách cư dân...
                  </td>
                </tr>
              ) : !residentsPage?.items.length ? (
                <tr>
                  <td colSpan={8} className="bm-td text-center py-8 text-slate-400">
                    Không có cư dân nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                residentsPage.items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="bm-td font-medium text-slate-900">{r.fullName}</td>
                    <td className="bm-td font-mono text-xs text-slate-700">{r.cccd}</td>
                    <td className="bm-td font-semibold text-indigo-800">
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
                        className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Xem / Sửa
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
        title={`Hồ sơ cư dân · ${editing?.fullName ?? ''}`}
        subtitle="CCCD được lưu dạng chuỗi 12 chữ số (giữ nguyên số 0 ở đầu)."
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending || !fullName.trim() || cccd.length !== 12}
              onClick={() => updateMutation.mutate()}
              className="bm-btn-primary"
            >
              Lưu hồ sơ
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="bm-label">Họ và tên *</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Số CCCD (12 chữ số) *</label>
            <input
              value={cccd}
              onChange={(e) => setCccd(normalizeCCCD(e.target.value))}
              className="bm-input font-mono"
            />
          </div>
          <div>
            <label className="bm-label">Ngày sinh *</label>
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Giới tính *</label>
            <select value={gender} onChange={(e) => setGender(e.target.value as Gender)} className="bm-select">
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
          <div>
            <label className="bm-label">Số điện thoại</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Nghề nghiệp</label>
            <input value={occupation} onChange={(e) => setOccupation(e.target.value)} className="bm-input" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
