import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { residencyApi } from '@/features/residency/api';
import type { ApartmentDetail, ApartmentStatus, ApartmentType } from '@/features/residency/types';
import { toast } from '@/lib/toast';
import { useRefreshHousehold } from './useRefreshHousehold';

interface ApartmentInfoTabProps {
  apartment: ApartmentDetail;
  mayManage: boolean;
}

/** Hồ sơ căn hộ: xem và sửa (A08, A10). */
export const ApartmentInfoTab: React.FC<ApartmentInfoTabProps> = ({ apartment, mayManage }) => {
  const refresh = useRefreshHousehold();
  const [editCode, setEditCode] = useState('');
  const [editFloor, setEditFloor] = useState(1);
  const [editArea, setEditArea] = useState(75);
  const [editType, setEditType] = useState<ApartmentType>('2PN');
  const [editStatus, setEditStatus] = useState<ApartmentStatus>('VACANT');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    setEditCode(apartment.code);
    setEditFloor(apartment.floor);
    setEditArea(apartment.area);
    setEditType(apartment.apartmentType);
    setEditStatus(apartment.status);
    setEditNotes(apartment.notes ?? '');
  }, [apartment]);

  const updateAptMutation = useMutation({
    mutationFn: () =>
      residencyApi.updateApartment(apartment.id, {
        code: editCode,
        floor: editFloor,
        area: editArea,
        apartmentType: editType,
        status: editStatus,
        notes: editNotes || null,
      }),
    onSuccess: () => {
      toast.success('Đã cập nhật hồ sơ căn hộ');
      refresh();
    },
  });

  return (
    <div className="bm-card p-6 max-w-3xl space-y-4">
      <h2 className="text-sm font-semibold text-slate-900">Hồ sơ căn hộ</h2>
      <fieldset disabled={!mayManage} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="bm-label">Mã căn hộ</label>
            <input value={editCode} onChange={(e) => setEditCode(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Tầng (1–30)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={editFloor}
              onChange={(e) => setEditFloor(Number(e.target.value))}
              className="bm-input"
            />
          </div>
          <div>
            <label className="bm-label">Diện tích (m²)</label>
            <input
              type="number"
              step="0.1"
              min={30}
              max={250}
              value={editArea}
              onChange={(e) => setEditArea(Number(e.target.value))}
              className="bm-input"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Lưu ý: Diện tích trên các hóa đơn đã lập trước đó vẫn giữ nguyên.
            </p>
          </div>
          <div>
            <label className="bm-label">Loại căn hộ</label>
            <select
              value={editType}
              onChange={(e) => setEditType(e.target.value as ApartmentType)}
              className="bm-select"
            >
              <option value="1PN">1PN</option>
              <option value="2PN">2PN</option>
              <option value="3PN">3PN</option>
              <option value="Penthouse">Penthouse</option>
            </select>
          </div>
          <div>
            <label className="bm-label">Trạng thái sử dụng</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as ApartmentStatus)}
              className="bm-select"
            >
              <option value="OCCUPIED">Đang ở</option>
              <option value="VACANT">Đang trống</option>
            </select>
          </div>
        </div>
        <div>
          <label className="bm-label">Ghi chú</label>
          <textarea
            rows={3}
            value={editNotes}
            onChange={(e) => setEditNotes(e.target.value)}
            className="bm-input"
          />
        </div>
      </fieldset>
      {mayManage && (
        <div className="pt-2">
          <button
            type="button"
            disabled={updateAptMutation.isPending}
            onClick={() => updateAptMutation.mutate()}
            className="bm-btn-primary"
          >
            <Save className="h-4 w-4" />
            {updateAptMutation.isPending ? 'Đang lưu...' : 'Lưu cập nhật hồ sơ'}
          </button>
        </div>
      )}
    </div>
  );
};
