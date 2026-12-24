import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { vehicleUtilityApi } from '@/features/billing/api';
import type { VehicleDetail, VehicleStatus, VehicleType } from '@/features/billing/types';
import { VEHICLE_STATUS_LABELS, VEHICLE_TYPE_LABELS } from '@/lib/labels';
import { formatDate, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { useApartments } from '@/features/residency/useDirectory';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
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
  const [cAptId, setCAptId] = useState(0);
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

  const { codeById: aptMap } = useApartments();

  const { data: vehiclesPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['vehicles', { apartmentId, licensePlate, vehicleType, status, page, size }],
    queryFn: () =>
      vehicleUtilityApi.getVehicles({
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
      vehicleUtilityApi.createVehicle({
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
      vehicleUtilityApi.updateVehicle(editing!.id, {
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
          <h1 className="bm-page-title">Xe gửi hầm</h1>
          <p className="bm-page-subtitle">
            Ô tô và xe máy đăng ký theo căn hộ. Ngày ngừng gửi quyết định kỳ cuối cùng tính phí.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Đăng ký xe mới
        </button>
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-ink-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={licensePlate}
            onChange={(e) => {
              setLicensePlate(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo biển số"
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
          value={vehicleType}
          onChange={(e) => {
            setVehicleType(e.target.value as VehicleType | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả loại xe</option>
          <option value="MOTORBIKE">Xe máy</option>
          <option value="CAR">Ô tô</option>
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
          <option value="ACTIVE">Đang gửi</option>
          <option value="INACTIVE">Đã ngừng gửi</option>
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
                <th className="bm-th">Nhãn hiệu, màu</th>
                <th className="bm-th">Ngày đăng ký</th>
                <th className="bm-th">Ngày ngừng gửi</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!vehiclesPage?.items.length ? (
                <TableStatus colSpan={9} loading={isLoading} error={isError} empty="Chưa có phương tiện nào khớp bộ lọc." onRetry={refetch} />
              ) : (
                vehiclesPage.items.map((v) => (
                  <tr key={v.id}>
                    <td className="bm-td tabular-nums font-semibold text-ink-900">{v.licensePlate}</td>
                    <td className="bm-td font-semibold">
                      {aptMap.get(v.apartmentId) ?? `#${v.apartmentId}`}
                    </td>
                    <td className="bm-td">{VEHICLE_TYPE_LABELS[v.vehicleType]}</td>
                    <td className="bm-td font-medium">{v.ownerName}</td>
                    <td className="bm-td text-ink-600">{v.brandModel ?? '—'}</td>
                    <td className="bm-td tabular-nums">{formatDate(v.registeredDate)}</td>
                    <td className="bm-td tabular-nums">{formatDate(v.endDate)}</td>
                    <td className="bm-td">
                      <Badge meta={VEHICLE_STATUS_LABELS[v.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        className="bm-row-action"
                      >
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
        title="Đăng ký xe gửi hầm mới"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={createMutation.isPending || !cAptId || !cPlate.trim() || !cOwner.trim() || !cRegDate}
              onClick={() => createMutation.mutate()}
              className="bm-btn-primary"
            >
              Đăng ký xe
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Căn hộ *">
            <ApartmentSelect value={cAptId} onChange={setCAptId} />
          </Field>
          <Field label="Loại xe *">
            <select value={cType} onChange={(e) => setCType(e.target.value as VehicleType)} className="bm-select">
              <option value="MOTORBIKE">Xe máy</option>
              <option value="CAR">Ô tô</option>
            </select>
          </Field>
          <Field label="Biển số xe *">
            <input value={cPlate} onChange={(e) => setCPlate(e.target.value)} className="bm-input tabular-nums" placeholder="30H-123.45" />
          </Field>
          <Field label="Chủ xe *">
            <input value={cOwner} onChange={(e) => setCOwner(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Ngày đăng ký *">
            <input type="date" value={cRegDate} onChange={(e) => setCRegDate(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Nhãn hiệu, dòng xe">
            <input value={cBrand} onChange={(e) => setCBrand(e.target.value)} className="bm-input" placeholder="Honda SH / Mazda CX-5" />
          </Field>
        </div>
      </Modal>

      {/* Update / Stop Parking Modal (V2-B04) */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Cập nhật xe ${editing?.licensePlate ?? ''}`}
        subtitle="Khi chuyển sang ngừng gửi xe, bắt buộc nhập ngày kết thúc."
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
          <Field label="Chủ xe *">
            <input value={eOwner} onChange={(e) => setEOwner(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Nhãn hiệu, dòng xe">
            <input value={eBrand} onChange={(e) => setEBrand(e.target.value)} className="bm-input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Trạng thái gửi xe">
              <select value={eStatus} onChange={(e) => setEStatus(e.target.value as VehicleStatus)} className="bm-select">
                <option value="ACTIVE">Đang gửi</option>
                <option value="INACTIVE">Ngừng gửi xe</option>
              </select>
            </Field>
            {eStatus === 'INACTIVE' && (
              <Field label={<>Ngày ngừng gửi (≥ {formatDate(editing?.registeredDate)}) *</>}>
                <input
                  type="date"
                  min={editing?.registeredDate}
                  value={eEndDate}
                  onChange={(e) => setEEndDate(e.target.value)}
                  className="bm-input"
                />
              </Field>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
