import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { residencyApi } from '@/features/residency/api';
import type { BookDetail, MemberRelation, Relationship } from '@/features/residency/types';
import { RELATIONSHIP_LABELS } from '@/lib/labels';
import { normalizeCCCD, todayISO } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { Field } from '@/components/ui/Field';
import { toast } from '@/lib/toast';
import { useRefreshHousehold } from './useRefreshHousehold';

interface ChangeRepresentativeModalProps {
  book: BookDetail;
  onClose: () => void;
}

/** Đổi người đại diện và cập nhật quan hệ của các thành viên (A16). */
export const ChangeRepresentativeModal: React.FC<ChangeRepresentativeModalProps> = ({ book, onClose }) => {
  const refresh = useRefreshHousehold();
  const [chDate, setChDate] = useState(todayISO());
  const [chName, setChName] = useState('');
  const [chCccd, setChCccd] = useState('');
  const [chPhone, setChPhone] = useState('');
  const [chNote, setChNote] = useState('');
  const [memberRels, setMemberRels] = useState<Record<number, Relationship>>(() =>
    Object.fromEntries(book.members.map((m) => [m.residentId, m.relationship])),
  );

  const changeRepMutation = useMutation({
    mutationFn: () => {
      const relList: MemberRelation[] = Object.entries(memberRels).map(([rid, rel]) => ({
        residentId: Number(rid),
        relationship: rel,
      }));
      return residencyApi.changeRepresentative(book.id, {
        effectiveDate: chDate,
        residentName: chName.trim(),
        cccd: normalizeCCCD(chCccd),
        phone: chPhone.trim(),
        note: chNote.trim() || undefined,
        memberRelationships: relList.length ? relList : undefined,
      });
    },
    onSuccess: () => {
      toast.success('Đã ghi nhận thay đổi người đại diện');
      refresh();
      onClose();
    },
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Đổi người đại diện"
      subtitle="Ngày hiệu lực không được ở tương lai và phải sau ngày bắt đầu của người đại diện hiện tại."
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="button"
            disabled={changeRepMutation.isPending || !chDate || !chName.trim() || !chPhone.trim() || chCccd.length !== 12}
            onClick={() => changeRepMutation.mutate()}
            className="bm-btn-primary"
          >
            Xác nhận đổi đại diện
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Ngày hiệu lực *">
            <input
              type="date"
              max={todayISO()}
              value={chDate}
              onChange={(e) => setChDate(e.target.value)}
              className="bm-input"
            />
          </Field>
          <Field label="Họ tên đại diện mới *">
            <input value={chName} onChange={(e) => setChName(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Số CCCD (12 chữ số) *">
            <input value={chCccd} onChange={(e) => setChCccd(normalizeCCCD(e.target.value))} className="bm-input tabular-nums" />
          </Field>
          <Field label="Số điện thoại *">
            <input value={chPhone} onChange={(e) => setChPhone(e.target.value)} className="bm-input" />
          </Field>
        </div>
        <Field label="Ghi chú">
          <input value={chNote} onChange={(e) => setChNote(e.target.value)} className="bm-input" />
        </Field>

        {book.members.length > 0 && (
          <div className="border-t border-ink-100 pt-3">
            <h4 className="text-xs font-semibold text-ink-700 mb-2">
              Cập nhật quan hệ các thành viên
            </h4>
            <div className="space-y-2">
              {book.members.map((m) => (
                <div key={m.residentId} className="flex items-center justify-between gap-3 bg-ink-50 rounded-lg px-3 py-2">
                  <span className="text-sm font-medium text-ink-800">{m.fullName}</span>
                  <select
                    value={memberRels[m.residentId] ?? m.relationship}
                    onChange={(e) =>
                      setMemberRels((prev) => ({
                        ...prev,
                        [m.residentId]: e.target.value as Relationship,
                      }))
                    }
                    className="bm-select !w-44 !py-1 text-xs"
                  >
                    {Object.entries(RELATIONSHIP_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
