import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search } from 'lucide-react';
import { billingService } from '@/services/billingService';
import { residencyService } from '@/services/residencyService';
import type { VehicleDetail, VehicleStatus, VehicleType } from '@/types/api';
import { VEHICLE_STATUS_LABELS, VEHICLE_TYPE_LABELS } from '@/lib/labels';
import { formatDate, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from '@/lib/toast';

export const VehiclesPage: React.FC = () => {
  const qc = useQueryClient();
  const [apartmentId, setApartmentId] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType | ''>('');
  const [status, setStatus] = useState<VehicleStatus | ''>('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  // Register modal (V2-B02)
  const [createOpen, setCreateOpen] = useState(false);
  const [cAptId, setCAptId] = useState<number>(101);
  const [cType, setCType] = useState<VehicleType>('MOTORBIKE');
  const [cPlate, setCPlate] = useState('');
  const [cOwner, setCOwner] = useState('');
  const [cRegDate, setCRegDate] = useState(todayISO());
  const [cBrand, setCBrand] = useState('');

  // Edit / Stop parking modal (V2-B04)
  const [editing, setEditing] = useState<VehicleDetail | null>(null);
  const [eOwner, setEOwner] = useState('');
  const [eBrand, setEBrand] = useState('');
  const [eStatus, setEStatus] = useState<VehicleStatus>('ACTIVE');
  const [eEndDate, setEEndDate] = useState('');

  const { data: apartmentsPage } = useQuery({
    queryKey: ['apartments', 'all'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
  });
  const aptMap = new Map((apartmentsPage?.items ?? []).map((a) => [a.id, a.code]));

  const { data: vehiclesPage, isLoading } = useQuery({
    queryKey: ['vehicles', { apartmentId, licensePlate, vehicleType, status, page, size }],
    queryFn: () =>
      billingService.getVehicles({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        licensePlate: licensePlate || undefined,
        vehicleType: vehicleType || undefined,
        status: status || undefined,
        page,
        size,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      billingService.createVehicle({
        apartmentId: cAptId,
        vehicleType: cType,
        licensePlate: cPlate.trim(),
        ownerName: cOwner.trim(),
        registeredDate: cRegDate,
        brandModel: cBrand.trim() || undefined,
      }),
    onSuccess: (created) => {
      toast.success('Đã đăng ký xe mới', `Biển số ${created.licensePlate}`);
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      setCreateOpen(false);
      setCPlate('');
      setCOwner('');
      setCBrand('');
    },
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      billingService.updateVehicle(editing!.id, {
        ownerName: eOwner.trim(),
        brandModel: eBrand.trim() || null,
        status: eStatus,
        endDate: eStatus === 'INACTIVE' ? eEndDate : undefined,
      }),
    onSuccess: () => {
      toast.success('Đã cập nhật thông tin xe');
      qc.invalidateQueries({ queryKey: ['vehicles'] });
      setEditing(null);
    },
  });

  const openEdit = (v: VehicleDetail) => {
    setEditing(v);
    setEOwner(v.ownerName);
    setEBrand(v.brandModel ?? '');
    setEStatus(v.status);
    setEEndDate(v.endDate ?? todayISO());
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quản lý Xe gửi hầm · V2 (V2-B01–V2-B04)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Đăng ký phương tiện ô tô/xe máy theo căn hộ và ghi nhận ngày ngừng gửi xe
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Đăng ký xe mới
        </button>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={licensePlate}
            onChange={(e) => {
              setLicensePlate(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm biển số xe..."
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
        <select
          value={vehicleType}
          onChange={(e) => {
            setVehicleType(e.target.value as VehicleType | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả loại xe</option>
          <option value="MOTORBIKE">Xe máy (MOTORBIKE)</option>
          <option value="CAR">Ô tô (CAR)</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as VehicleStatus | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang gửi (ACTIVE)</option>
          <option value="INACTIVE">Đã ngừng gửi (INACTIVE)</option>
        </select>
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Biển số</th>
                <th className="bm-th">Căn hộ</th>
                <th className="bm-th">Loại xe</th>
                <th className="bm-th">Chủ xe</th>
                <th className="bm-th">Nhãn hiệu / Màu</th>
                <th className="bm-th">Ngày đăng ký</th>
                <th className="bm-th">Ngày ngừng gửi</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="bm-td text-center py-8 text-slate-400">
                    Đang tải danh sách xe...
                  </td>
                </tr>
              ) : !vehiclesPage?.items.length ? (
                <tr>
                  <td colSpan={9} className="bm-td text-center py-8 text-slate-400">
                    Chưa có phương tiện nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                vehiclesPage.items.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="bm-td font-mono font-bold text-slate-900">{v.licensePlate}</td>
                    <td className="bm-td font-semibold text-indigo-800">
                      {aptMap.get(v.apartmentId) ?? `#${v.apartmentId}`}
                    </td>
                    <td className="bm-td">{VEHICLE_TYPE_LABELS[v.vehicleType]}</td>
                    <td className="bm-td font-medium">{v.ownerName}</td>
                    <td className="bm-td text-slate-600">{v.brandModel ?? '—'}</td>
                    <td className="bm-td tabular-nums">{formatDate(v.registeredDate)}</td>
                    <td className="bm-td tabular-nums">{formatDate(v.endDate)}</td>
                    <td className="bm-td">
                      <Badge meta={VEHICLE_STATUS_LABELS[v.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Cập nhật
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {vehiclesPage && (
          <Pagination
            page={vehiclesPage.page}
            size={vehiclesPage.size}
            totalElements={vehiclesPage.totalElements}
            totalPages={vehiclesPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Create Vehicle Modal (V2-B02) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Đăng ký xe gửi hầm mới (V2-B02)"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={createMutation.isPending || !cPlate.trim() || !cOwner.trim()}
              onClick={() => createMutation.mutate()}
              className="bm-btn-primary"
            >
              Đăng ký xe
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="bm-label">Căn hộ *</label>
            <select value={cAptId} onChange={(e) => setCAptId(Number(e.target.value))} className="bm-select">
              {(apartmentsPage?.items ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="bm-label">Loại xe *</label>
            <select value={cType} onChange={(e) => setCType(e.target.value as VehicleType)} className="bm-select">
              <option value="MOTORBIKE">Xe máy</option>
              <option value="CAR">Ô tô</option>
            </select>
          </div>
          <div>
            <label className="bm-label">Biển số xe *</label>
            <input value={cPlate} onChange={(e) => setCPlate(e.target.value)} className="bm-input font-mono" placeholder="30H-123.45" />
          </div>
          <div>
            <label className="bm-label">Chủ xe *</label>
            <input value={cOwner} onChange={(e) => setCOwner(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Ngày đăng ký *</label>
            <input type="date" value={cRegDate} onChange={(e) => setCRegDate(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Nhãn hiệu / Dòng xe</label>
            <input value={cBrand} onChange={(e) => setCBrand(e.target.value)} className="bm-input" placeholder="Honda SH / Mazda CX-5" />
          </div>
        </div>
      </Modal>

      {/* Update / Stop Parking Modal (V2-B04) */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Cập nhật xe · ${editing?.licensePlate ?? ''}`}
        subtitle="Khi chuyển sang INACTIVE (ngừng gửi xe) bắt buộc nhập ngày kết thúc (endDate)."
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending || !eOwner.trim() || (eStatus === 'INACTIVE' && !eEndDate)}
              onClick={() => updateMutation.mutate()}
              className="bm-btn-primary"
            >
              Lưu thay đổi
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label className="bm-label">Chủ xe *</label>
            <input value={eOwner} onChange={(e) => setEOwner(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Nhãn hiệu / Dòng xe</label>
            <input value={eBrand} onChange={(e) => setEBrand(e.target.value)} className="bm-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="bm-label">Trạng thái gửi xe</label>
              <select value={eStatus} onChange={(e) => setEStatus(e.target.value as VehicleStatus)} className="bm-select">
                <option value="ACTIVE">Đang gửi (ACTIVE)</option>
                <option value="INACTIVE">Ngừng gửi xe (INACTIVE)</option>
              </select>
            </div>
            {eStatus === 'INACTIVE' && (
              <div>
                <label className="bm-label">Ngày ngừng gửi (≥ {formatDate(editing?.registeredDate)}) *</label>
                <input
                  type="date"
                  min={editing?.registeredDate}
                  value={eEndDate}
                  onChange={(e) => setEEndDate(e.target.value)}
                  className="bm-input"
                />
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
