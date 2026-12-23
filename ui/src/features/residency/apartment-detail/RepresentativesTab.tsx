import React from 'react';
import { UserCheck } from 'lucide-react';
import type { Representative } from '@/features/residency/types';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';

interface RepresentativesTabProps {
  representatives: Representative[];
  canChange: boolean;
  onChange: () => void;
}

/** Lịch sử người đại diện của căn hộ (A15). */
export const RepresentativesTab: React.FC<RepresentativesTabProps> = ({
  representatives,
  canChange,
  onChange,
}) => {


  return (
    <div className="bm-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Timeline Người đại diện chịu trách nhiệm thanh toán
          </h2>
          <p className="text-xs text-slate-500">Theo dõi đầy đủ lịch sử thay đổi đại diện theo ngày hiệu lực</p>
        </div>
        {canChange && (
          <button type="button" onClick={onChange} className="bm-btn-primary text-xs">
            <UserCheck className="h-4 w-4" />
            Đổi người đại diện
          </button>
        )}
      </div>

      <div className="space-y-3">
        {!representatives.length ? (
          <p className="text-xs text-slate-400 py-6 text-center">Chưa có lịch sử người đại diện.</p>
        ) : (
          representatives.map((rep) => (
            <div
              key={rep.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 bg-slate-50/40"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{rep.residentName}</span>
                  <Badge
                    label={rep.endDate ? 'Đã kết thúc' : 'Đang hiệu lực'}
                    tone={rep.endDate ? 'slate' : 'emerald'}
                  />
                </div>
                <div className="text-xs text-slate-600">
                  CCCD: <span className="font-mono font-medium">{rep.cccd}</span> · SĐT:{' '}
                  <span className="font-medium">{rep.phone}</span>
                </div>
                {rep.note && <div className="text-xs text-slate-500">Ghi chú: {rep.note}</div>}
              </div>
              <div className="text-right text-xs text-slate-500 tabular-nums">
                <div>Hiệu lực từ: <span className="font-semibold text-slate-800">{formatDate(rep.effectiveDate)}</span></div>
                <div>Đến ngày: <span className="font-semibold text-slate-800">{rep.endDate ? formatDate(rep.endDate) : 'Nay'}</span></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
