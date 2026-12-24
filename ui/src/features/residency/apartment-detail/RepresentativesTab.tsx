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
          <h2 className="bm-section-title">
            Người đại diện thanh toán
          </h2>
          <p className="text-xs text-ink-500">Người đứng tên nhận hóa đơn và phiếu thu của căn, theo từng thời kỳ.</p>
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
          <p className="text-xs text-ink-500 py-6 text-center">Chưa có lịch sử người đại diện.</p>
        ) : (
          representatives.map((rep) => (
            <div
              key={rep.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-ink-200 p-4 bg-ink-50/40"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink-900">{rep.residentName}</span>
                  <Badge
                    label={rep.endDate ? 'Đã kết thúc' : 'Đang hiệu lực'}
                    tone={rep.endDate ? 'off' : 'ok'}
                  />
                </div>
                <div className="text-xs text-ink-600">
                  CCCD: <span className="tabular-nums font-medium">{rep.cccd}</span>, SĐT:{' '}
                  <span className="font-medium">{rep.phone}</span>
                </div>
                {rep.note && <div className="text-xs text-ink-500">Ghi chú: {rep.note}</div>}
              </div>
              <div className="text-right text-xs text-ink-500 tabular-nums">
                <div>Hiệu lực từ: <span className="font-semibold text-ink-800">{formatDate(rep.effectiveDate)}</span></div>
                <div>Đến ngày: <span className="font-semibold text-ink-800">{rep.endDate ? formatDate(rep.endDate) : 'Nay'}</span></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
