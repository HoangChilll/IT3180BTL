import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { residencyApi } from '@/features/residency/api';
import type { BookDetail } from '@/features/residency/types';
import { todayISO } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { Field } from '@/components/ui/Field';
import { toast } from '@/lib/toast';
import { useRefreshHousehold } from './useRefreshHousehold';

interface CloseBookModalProps {
  book: BookDetail;
  onClose: () => void;
}

/** Đóng sổ hộ khi không còn thành viên (A14). */
export const CloseBookModal: React.FC<CloseBookModalProps> = ({ book, onClose }) => {
  const refresh = useRefreshHousehold();
  const [closedOn, setClosedOn] = useState(todayISO());
  const closeBookMutation = useMutation({
    mutationFn: () => residencyApi.updateHouseholdBook(book.id, { closedOn }),
    onSuccess: () => {
      toast.success('Đã đóng sổ hộ khẩu');
      refresh();
      onClose();
    },
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Đóng sổ hộ khẩu ${book.bookNo}`}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="button"
            disabled={closeBookMutation.isPending || !closedOn}
            onClick={() => closeBookMutation.mutate()}
            className="bm-btn-danger"
          >
            Xác nhận đóng sổ
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-ink-600">
          Chỉ đóng được sổ khi không còn thành viên nào đang ở.
        </p>
        <Field label="Ngày đóng sổ *">
          <input type="date" value={closedOn} onChange={(e) => setClosedOn(e.target.value)} className="bm-input" />
        </Field>
      </div>
    </Modal>
  );
};
