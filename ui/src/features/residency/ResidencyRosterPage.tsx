import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { residencyApi } from '@/features/residency/api';
import type { ResidencyStatus } from '@/features/residency/types';
import { RELATIONSHIP_LABELS, RESIDENCY_EVENT_LABELS, RESIDENCY_STATUS_LABELS } from '@/lib/labels';
import { formatDate, todayISO, triggerBlobDownload } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';
import { runReported } from '@/lib/withMock';

export const ResidencyRosterPage: React.FC = () => {
  const [apartmentId, setApartmentId] = useState('');
  const [residencyStatus, setResidencyStatus] = useState<ResidencyStatus | ''>('');
  const [asOf, setAsOf] = useState(todayISO());
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [exporting, setExporting] = useState(false);

  const { data: roster, isLoading, isError, refetch } = useQuery({
    queryKey: ['residency-roster', { apartmentId, residencyStatus, asOf, page, size }],
    queryFn: () =>
      residencyApi.getResidencyRoster({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        residencyStatus: residencyStatus || undefined,
        asOf: asOf || undefined,
        page,
        size,
      }),
  });

  const handleExportXlsx = async () => {
    setExporting(true);
    await runReported(async () => {
      const blob = await residencyApi.exportResidencyRosterXlsx({
        apartmentId: apartmentId ? Number(apartmentId) : undefined,
        residencyStatus: residencyStatus || undefined,
        asOf: asOf || undefined,
      });
      triggerBlobDownload(blob, `bao-cao-nhan-khau-${asOf || todayISO()}.xlsx`);
      toast.success('Đã xuất báo cáo nhân khẩu');
    });
    setExporting(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Báo cáo nhân khẩu</h1>
          <p className="bm-page-subtitle">
            Nhân khẩu của tòa nhà tại một ngày chốt, kèm các biến động cư trú đến ngày đó.
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportXlsx}
          className="bm-btn-primary"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Đang xuất' : 'Xuất Excel'}
        </button>
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-3 gap-3">
        <Field label="Căn hộ">
          <ApartmentSelect
          value={apartmentId}
          onChange={(id) => {
            setApartmentId(id ? String(id) : '');
            setPage(0);
          }}
          placeholder="Tất cả căn hộ"
        />
        </Field>
        <Field label="Trạng thái cư trú">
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
        </Field>
        <Field label="Ngày chốt báo cáo">
          <input
            type="date"
            value={asOf}
            onChange={(e) => {
              setAsOf(e.target.value);
              setPage(0);
            }}
            className="bm-input"
          />
        </Field>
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
              {!roster?.rows.items.length ? (
                <TableStatus colSpan={6} loading={isLoading} error={isError} empty="Không có dữ liệu nhân khẩu phù hợp." onRetry={refetch} />
              ) : (
                roster.rows.items.map((row) => (
                  <tr key={row.residentId} className="align-top">
                    <td className="bm-td font-semibold text-ink-900">{row.apartmentCode}</td>
                    <td className="bm-td font-medium text-ink-900">{row.fullName}</td>
                    <td className="bm-td tabular-nums">{row.cccd}</td>
                    <td className="bm-td">{RELATIONSHIP_LABELS[row.relationship]}</td>
                    <td className="bm-td">
                      <Badge meta={RESIDENCY_STATUS_LABELS[row.residencyStatus]} />
                    </td>
                    <td className="bm-td">
                      {row.events.length === 0 ? (
                        <span className="text-xs text-ink-500">Không có biến động</span>
                      ) : (
                        <ul className="space-y-1">
                          {row.events.map((ev) => (
                            <li key={ev.id} className="text-xs flex flex-wrap items-center gap-1.5">
                              <Badge meta={RESIDENCY_EVENT_LABELS[ev.eventType]} />
                              <span className="text-ink-600 tabular-nums">
                                {formatDate(ev.fromDate)} đến {ev.toDate ? formatDate(ev.toDate) : 'nay'}
                              </span>
                              <span className="text-ink-500 truncate max-w-[200px]">({ev.reason})</span>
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
