import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { residencyApi } from '@/features/residency/api';
import type { BookDetail, Relationship } from '@/features/residency/types';
import { RELATIONSHIP_LABELS } from '@/lib/labels';
import { normalizeCCCD, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { Field } from '@/components/ui/Field';
import { toast } from '@/lib/toast';
import { useRefreshHousehold } from './useRefreshHousehold';

interface SplitBookModalProps {
  book: BookDetail;
  onClose: () => void;
}

/** Tách một số thành viên sang sổ mới ở căn hộ khác (A17). */
export const SplitBookModal: React.FC<SplitBookModalProps> = ({ book, onClose }) => {
  const refresh = useRefreshHousehold();
  const [splitTargetAptId, setSplitTargetAptId] = useState<number>(0);
  const [splitBookNo, setSplitBookNo] = useState('');
  const [splitDate, setSplitDate] = useState(todayISO());
  const [splitRepName, setSplitRepName] = useState('');
  const [splitRepCccd, setSplitRepCccd] = useState('');
  const [splitRepPhone, setSplitRepPhone] = useState('');
  const [splitSelectedIds, setSplitSelectedIds] = useState<number[]>([]);
  const [splitMemberRels, setSplitMemberRels] = useState<Record<number, Relationship>>({});
  const [replRepName, setReplRepName] = useState('');
  const [replRepCccd, setReplRepCccd] = useState('');
  const [replRepPhone, setReplRepPhone] = useState('');

  // Kiểm tra tự động: người đại diện cũ có nằm trong nhóm chuyển đi và sổ nguồn vẫn còn người?
  const currentRepName = book.representative?.residentName;
  const movingCurrentRep =
    !!currentRepName &&
    book.members.some(
      (m) => splitSelectedIds.includes(m.residentId) && m.fullName === currentRepName,
    );
  const remainingCount = book.members.length - splitSelectedIds.length;
  const needsReplacementRep = movingCurrentRep && remainingCount > 0;

  const splitMutation = useMutation({
    mutationFn: () =>
      residencyApi.splitHouseholdBook(book.id, {
        targetApartmentId: splitTargetAptId,
        bookNo: splitBookNo.trim(),
        effectiveDate: splitDate,
        representative: {
          residentName: splitRepName.trim(),
          cccd: normalizeCCCD(splitRepCccd),
          phone: splitRepPhone.trim(),
        },
        members: splitSelectedIds.map((rid) => ({
          residentId: rid,
          relationship: splitMemberRels[rid] || 'OTHER',
        })),
        replacementRepresentative: needsReplacementRep
          ? {
              residentName: replRepName.trim(),
              cccd: normalizeCCCD(replRepCccd),
              phone: replRepPhone.trim(),
            }
          : undefined,
      }),
    onSuccess: (res) => {
      toast.success(
        'Tách sổ hộ khẩu thành công',
        `Đã chuyển ${res.movedResidentIds.length} nhân khẩu sang sổ #${res.newBookId}.`,
      );
      refresh();
      onClose();
    },
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Tách sổ hộ khẩu"
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="bm-btn-secondary">
            Hủy
          </button>
          <button
            type="button"
            disabled={
              splitMutation.isPending ||
              !splitTargetAptId ||
              !splitBookNo.trim() ||
              !splitDate ||
              splitSelectedIds.length === 0 ||
              !splitRepName.trim() ||
              !splitRepPhone.trim() ||
              splitRepCccd.length !== 12 ||
              (needsReplacementRep && (!replRepName.trim() || !replRepPhone.trim() || replRepCccd.length !== 12))
            }
            onClick={() => splitMutation.mutate()}
            className="bm-btn-primary"
          >
            Tách sổ
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Căn hộ đích *">
            <ApartmentSelect
              value={splitTargetAptId}
              onChange={setSplitTargetAptId}
              excludeId={book.apartmentId}
              placeholder="Chọn căn đích"
            />
          </Field>
          <Field label="Số sổ mới *">
            <input value={splitBookNo} onChange={(e) => setSplitBookNo(e.target.value)} className="bm-input" placeholder="SHK-2026-NEW" />
          </Field>
          <Field label="Ngày hiệu lực *">
            <input type="date" value={splitDate} onChange={(e) => setSplitDate(e.target.value)} className="bm-input" />
          </Field>
        </div>

        <Field label="Chọn thành viên chuyển sang sổ mới *">
          <div className="space-y-2 border border-ink-200 rounded-md p-3">
            {book.members.map((m) => {
              const checked = splitSelectedIds.includes(m.residentId);
              return (
                <div key={m.residentId} className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSplitSelectedIds((p) => [...p, m.residentId]);
                          setSplitMemberRels((p) => ({ ...p, [m.residentId]: m.relationship }));
                        } else {
                          setSplitSelectedIds((p) => p.filter((x) => x !== m.residentId));
                        }
                      }}
                    />
                    <span className="font-medium text-ink-800">{m.fullName}</span>
                    {m.fullName === currentRepName && (
                      <Badge label="Đại diện hiện tại" tone="part" />
                    )}
                  </label>
                  {checked && (
                    <select
                      value={splitMemberRels[m.residentId] ?? 'HEAD'}
                      onChange={(e) =>
                        setSplitMemberRels((p) => ({
                          ...p,
                          [m.residentId]: e.target.value as Relationship,
                        }))
                      }
                      className="bm-select !w-40 !py-1 text-xs"
                    >
                      {Object.entries(RELATIONSHIP_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>
                          {l}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        </Field>

        <div className="border-t border-ink-100 pt-3">
          <h4 className="text-xs font-semibold text-ink-700 mb-2">Người đại diện của sổ mới</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input value={splitRepName} onChange={(e) => setSplitRepName(e.target.value)} className="bm-input" placeholder="Họ tên *" aria-label="Họ tên" />
            <input value={splitRepCccd} onChange={(e) => setSplitRepCccd(normalizeCCCD(e.target.value))} className="bm-input tabular-nums" placeholder="CCCD 12 số *" aria-label="CCCD 12 số" />
            <input value={splitRepPhone} onChange={(e) => setSplitRepPhone(e.target.value)} className="bm-input" placeholder="Số điện thoại *" aria-label="Số điện thoại" />
          </div>
        </div>

        {/* Tự động hiện replacementRepresentative khi đại diện cũ chuyển đi và sổ nguồn còn người */}
        {needsReplacementRep && (
          <div className="rounded-md border border-warn-300 bg-warn-50 p-3.5 space-y-2.5">
            <h4 className="text-xs font-semibold text-warn-900">
              Người đại diện thay thế cho sổ nguồn *
            </h4>
            <p className="text-xs text-warn-800">
              Người đại diện hiện tại ({currentRepName}) nằm trong nhóm chuyển đi và sổ nguồn vẫn còn {remainingCount} thành viên.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input value={replRepName} onChange={(e) => setReplRepName(e.target.value)} className="bm-input" placeholder="Họ tên thay thế *" aria-label="Họ tên thay thế" />
              <input value={replRepCccd} onChange={(e) => setReplRepCccd(normalizeCCCD(e.target.value))} className="bm-input tabular-nums" placeholder="CCCD 12 số *" aria-label="CCCD 12 số" />
              <input value={replRepPhone} onChange={(e) => setReplRepPhone(e.target.value)} className="bm-input" placeholder="Số điện thoại *" aria-label="Số điện thoại" />
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
