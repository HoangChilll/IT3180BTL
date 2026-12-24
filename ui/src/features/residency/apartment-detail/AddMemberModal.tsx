import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { residencyApi } from '@/features/residency/api';
import type { BookDetail, EntryStatus, Gender, Relationship } from '@/features/residency/types';
import { RELATIONSHIP_LABELS } from '@/lib/labels';
import { normalizeCCCD, todayISO } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { useResidents } from '@/features/residency/useDirectory';
import { Field } from '@/components/ui/Field';
import { toast } from '@/lib/toast';
import { useRefreshHousehold } from './useRefreshHousehold';

interface AddMemberModalProps {
  book: BookDetail;
  onClose: () => void;
}

/** Thêm cư dân mới hoặc cư dân đã có hồ sơ vào sổ hộ (A20). */
export const AddMemberModal: React.FC<AddMemberModalProps> = ({ book, onClose }) => {
  const refresh = useRefreshHousehold();
  const { residents } = useResidents(true);
  const [memberMode, setMemberMode] = useState<'existing' | 'new'>('new');
  const [existingResId, setExistingResId] = useState<number>(0);
  const [addFromDate, setAddFromDate] = useState(todayISO());
  const [addRel, setAddRel] = useState<Relationship>('CHILD');
  const [addStatus, setAddStatus] = useState<EntryStatus>('PERMANENT');
  const [newResName, setNewResName] = useState('');
  const [newResCccd, setNewResCccd] = useState('');
  const [newResDob, setNewResDob] = useState('2000-01-01');
  const [newResGender, setNewResGender] = useState<Gender>('MALE');
  const [newResPhone, setNewResPhone] = useState('');
  const [newResOcc, setNewResOcc] = useState('');

  const addMemberMutation = useMutation({
    mutationFn: () =>
      residencyApi.addMemberToBook(
        book.id,
        memberMode === 'existing'
          ? {
              fromDate: addFromDate,
              relationship: addRel,
              residencyStatus: addStatus,
              residentId: existingResId,
            }
          : {
              fromDate: addFromDate,
              relationship: addRel,
              residencyStatus: addStatus,
              newResident: {
                fullName: newResName.trim(),
                cccd: normalizeCCCD(newResCccd),
                dob: newResDob,
                gender: newResGender,
                phone: newResPhone.trim() || undefined,
                occupation: newResOcc.trim() || undefined,
              },
            },
      ),
    onSuccess: () => {
      toast.success('Đã thêm nhân khẩu vào sổ hộ khẩu');
      refresh();
      onClose();
    },
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Thêm nhân khẩu vào sổ hộ khẩu"
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="button"
            disabled={
              addMemberMutation.isPending ||
              (memberMode === 'existing' ? !existingResId : !newResName.trim() || !newResDob || newResCccd.length !== 12) ||
              !addFromDate
            }
            onClick={() => addMemberMutation.mutate()}
            className="bm-btn-primary"
          >
            Thêm nhân khẩu
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-2 p-1 bg-ink-100 rounded-lg">
          <button
            type="button"
            onClick={() => setMemberMode('new')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
              memberMode === 'new' ? 'bg-white text-brand-800' : 'text-ink-600'
            }`}
          >
            Tạo hồ sơ cư dân mới
          </button>
          <button
            type="button"
            onClick={() => setMemberMode('existing')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
              memberMode === 'existing' ? 'bg-white text-brand-800' : 'text-ink-600'
            }`}
          >
            Chọn cư dân đã có hồ sơ
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Ngày nhập sổ *">
            <input type="date" value={addFromDate} onChange={(e) => setAddFromDate(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Quan hệ với chủ hộ *">
            <select value={addRel} onChange={(e) => setAddRel(e.target.value as Relationship)} className="bm-select">
              {Object.entries(RELATIONSHIP_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Trạng thái cư trú *">
            <select value={addStatus} onChange={(e) => setAddStatus(e.target.value as EntryStatus)} className="bm-select">
              <option value="PERMANENT">Thường trú</option>
              <option value="TEMPORARY">Tạm trú</option>
            </select>
          </Field>
        </div>

        {memberMode === 'existing' ? (
          <Field label="Chọn cư dân *">
            <SearchSelect
              options={residents.map((r) => ({ value: r.id, label: `${r.fullName}, CCCD ${r.cccd}` }))}
              value={existingResId}
              onChange={setExistingResId}
              placeholder="Tìm theo họ tên hoặc CCCD"
            />
          </Field>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-ink-100">
            <Field label="Họ và tên *">
              <input value={newResName} onChange={(e) => setNewResName(e.target.value)} className="bm-input" />
            </Field>
            <Field label="CCCD (12 chữ số) *">
              <input value={newResCccd} onChange={(e) => setNewResCccd(normalizeCCCD(e.target.value))} className="bm-input tabular-nums" placeholder="001200123456" />
            </Field>
            <Field label="Ngày sinh *">
              <input type="date" value={newResDob} onChange={(e) => setNewResDob(e.target.value)} className="bm-input" />
            </Field>
            <Field label="Giới tính *">
              <select value={newResGender} onChange={(e) => setNewResGender(e.target.value as Gender)} className="bm-select">
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
                <option value="OTHER">Khác</option>
              </select>
            </Field>
            <Field label="Số điện thoại">
              <input value={newResPhone} onChange={(e) => setNewResPhone(e.target.value)} className="bm-input" />
            </Field>
            <Field label="Nghề nghiệp">
              <input value={newResOcc} onChange={(e) => setNewResOcc(e.target.value)} className="bm-input" />
            </Field>
          </div>
        )}
      </div>
    </Modal>
  );
};
