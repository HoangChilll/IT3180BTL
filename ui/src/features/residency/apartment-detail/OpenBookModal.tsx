import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { residencyApi } from '@/features/residency/api';
import { normalizeCCCD, todayISO } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/lib/toast';
import { useRefreshHousehold } from './useRefreshHousehold';

interface OpenBookModalProps {
  apartmentId: number;
  onClose: () => void;
  onOpened: (bookId: number) => void;
}

/** Mở sổ hộ mới cho căn hộ, kèm người đại diện đầu tiên (A13). */
export const OpenBookModal: React.FC<OpenBookModalProps> = ({ apartmentId, onClose, onOpened }) => {
  const refresh = useRefreshHousehold();
  const [newBookNo, setNewBookNo] = useState('');
  const [newIssuedOn, setNewIssuedOn] = useState(todayISO());
  const [repName, setRepName] = useState('');
  const [repCccd, setRepCccd] = useState('');
  const [repPhone, setRepPhone] = useState('');
  const [repNote, setRepNote] = useState('');

  const openBookMutation = useMutation({
    mutationFn: () =>
      residencyApi.openHouseholdBook(apartmentId, {
        bookNo: newBookNo.trim(),
        issuedOn: newIssuedOn,
        representative: {
          residentName: repName.trim(),
          cccd: normalizeCCCD(repCccd),
          phone: repPhone.trim(),
          note: repNote.trim() || undefined,
        },
      }),
    onSuccess: (created) => {
      toast.success('Đã mở sổ hộ khẩu mới', `Số sổ ${created.bookNo}`);
      refresh();
      onOpened(created.id);
    },
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Mở sổ hộ khẩu mới"
      subtitle="Ghi nhận số sổ mới cùng thông tin người đại diện đầu tiên của căn hộ."
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="button"
            disabled={openBookMutation.isPending || !newBookNo || !repName || repCccd.length !== 12}
            onClick={() => openBookMutation.mutate()}
            className="bm-btn-primary"
          >
            Mở sổ hộ khẩu
          </button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="bm-label">Số sổ hộ khẩu *</label>
            <input value={newBookNo} onChange={(e) => setNewBookNo(e.target.value)} className="bm-input" placeholder="SHK-2026-1503" />
          </div>
          <div>
            <label className="bm-label">Ngày cấp *</label>
            <input type="date" value={newIssuedOn} onChange={(e) => setNewIssuedOn(e.target.value)} className="bm-input" />
          </div>
        </div>
        <div className="border-t border-slate-100 pt-3">
          <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2.5">Người đại diện đầu tiên</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="bm-label">Họ và tên *</label>
              <input value={repName} onChange={(e) => setRepName(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Số CCCD (12 chữ số) *</label>
              <input value={repCccd} onChange={(e) => setRepCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" placeholder="001090123456" />
            </div>
            <div>
              <label className="bm-label">Số điện thoại *</label>
              <input value={repPhone} onChange={(e) => setRepPhone(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Ghi chú</label>
              <input value={repNote} onChange={(e) => setRepNote(e.target.value)} className="bm-input" />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
