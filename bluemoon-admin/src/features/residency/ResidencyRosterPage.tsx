import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { residencyService } from '@/services/residencyService';
import type { ResidencyStatus } from '@/types/api';
import { RELATIONSHIP_LABELS, RESIDENCY_EVENT_LABELS, RESIDENCY_STATUS_LABELS } from '@/lib/labels';
import { formatDate, todayISO, triggerBlobDownload } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { toast } from '@/lib/toast';

export const ResidencyRosterPage: React.FC = () => {
  const [apartmentId, setApartmentId] = useState('');
  const [residencyStatus, setResidencyStatus] = useState<ResidencyStatus | ''>('');
  const [asOf, setAsOf] = useState(todayISO());
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [exporting, setExporting] = useState(false);

  const { data: apartmentsPage } = useQuery({
    queryKey: ['apartments', 'all'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
  });

  const { data: roster, isLoading } = useQuery({
    queryKey: ['residency-roster', { apartmentId, residencyStatus, asOf, page, size }],
    queryFn: () =>
      residencyService.getResidencyRoster({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        residencyStatus: residencyStatus || undefined,
        asOf,
        page,
        size,
      }),
  });

  const handleExportXlsx = async () => {
    setExporting(true);
    try {
      const blob = await residencyService.exportResidencyRosterXlsx({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        residencyStatus: residencyStatus || undefined,
        asOf,
      });
      triggerBlobDownload(blob, `bao-cao-nhan-khau-${asOf}.xlsx`);
      toast.success('Xuất Excel thành công', `Đã tải tệp bao-cao-nhan-khau-${asOf}.xlsx`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Báo cáo nhân khẩu (A26)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Danh sách nhân khẩu kèm biến động cư trú liên quan tại ngày chốt, hỗ trợ xuất Excel (.xlsx)
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportXlsx}
          className="bm-btn-primary"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Đang xuất...' : 'Xuất Excel (.xlsx)'}
        </button>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="bm-label">Căn hộ</label>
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
                {a.code} (Tầng {a.floor})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="bm-label">Trạng thái cư trú</label>
          <select
            value={residencyStatus}
            onChange={(e) => {
              setResidencyStatus(e.target.value as ResidencyStatus | '');
              setPage(0);
            }}
            className="bm-select"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PERMANENT">Thường trú</option>
            <option value="TEMPORARY">Tạm trú</option>
            <option value="ABSENT">Tạm vắng</option>
            <option value="MOVED_OUT">Đã chuyển đi</option>
          </select>
        </div>
        <div>
          <label className="bm-label">Ngày chốt báo cáo (asOf)</label>
          <input
            type="date"
            value={asOf}
            onChange={(e) => {
              setAsOf(e.target.value);
              setPage(0);
            }}
            className="bm-input"
          />
        </div>
      </div>

      {/* Table reading nested roster.rows (Page<RosterRow>) */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Căn hộ</th>
                <th className="bm-th">Họ và tên</th>
                <th className="bm-th">CCCD</th>
                <th className="bm-th">Quan hệ</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th">Biến động liên quan</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="bm-td text-center py-8 text-slate-400">
                    Đang tổng hợp danh sách nhân khẩu...
                  </td>
                </tr>
              ) : !roster?.rows.items.length ? (
                <tr>
                  <td colSpan={6} className="bm-td text-center py-8 text-slate-400">
                    Không có dữ liệu nhân khẩu phù hợp.
                  </td>
                </tr>
              ) : (
                roster.rows.items.map((row) => (
                  <tr key={row.residentId} className="hover:bg-slate-50/70 align-top">
                    <td className="bm-td font-semibold text-indigo-800">{row.apartmentCode}</td>
                    <td className="bm-td font-medium text-slate-900">{row.fullName}</td>
                    <td className="bm-td font-mono text-xs">{row.cccd}</td>
                    <td className="bm-td">{RELATIONSHIP_LABELS[row.relationship]}</td>
                    <td className="bm-td">
                      <Badge meta={RESIDENCY_STATUS_LABELS[row.residencyStatus]} />
                    </td>
                    <td className="bm-td">
                      {row.events.length === 0 ? (
                        <span className="text-xs text-slate-400">Không có biến động</span>
                      ) : (
                        <ul className="space-y-1">
                          {row.events.map((ev) => (
                            <li key={ev.id} className="text-xs flex flex-wrap items-center gap-1.5">
                              <Badge meta={RESIDENCY_EVENT_LABELS[ev.eventType]} />
                              <span className="text-slate-600 tabular-nums">
                                {formatDate(ev.fromDate)} → {ev.toDate ? formatDate(ev.toDate) : 'Nay'}
                              </span>
                              <span className="text-slate-500 truncate max-w-[200px]">({ev.reason})</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {roster?.rows && (
          <Pagination
            page={roster.rows.page}
            size={roster.rows.size}
            totalElements={roster.rows.totalElements}
            totalPages={roster.rows.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>
    </div>
  );
};
