import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, FileText, Plus } from 'lucide-react';
import { residencyService } from '@/services/residencyService';
import type { EventRow, Relationship, ResidencyEventType } from '@/types/api';
import { RELATIONSHIP_LABELS, RESIDENCY_EVENT_LABELS } from '@/lib/labels';
import { formatDate, normalizeCCCD, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';
import { toast } from '@/lib/toast';

export const ResidencyEventsPage: React.FC = () => {
  const qc = useQueryClient();
  const [eventTypeFilter, setEventTypeFilter] = useState<ResidencyEventType | ''>('');
  const [apartmentFilter, setApartmentFilter] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  // Record Event modal state (A22)
  const [recordOpen, setRecordOpen] = useState(false);
  const [residentId, setResidentId] = useState<number>(0);
  const [eventType, setEventType] = useState<ResidencyEventType>('TEMPORARY');
  const [fromDate, setFromDate] = useState(todayISO());
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [moveScope, setMoveScope] = useState<'internal' | 'external'>('external');
  const [destAptId, setDestAptId] = useState<number>(0);
  const [destRel, setDestRel] = useState<Relationship>('OTHER');
  const [needReplRep, setNeedReplRep] = useState(false);
  const [replName, setReplName] = useState('');
  const [replCccd, setReplCccd] = useState('');
  const [replPhone, setReplPhone] = useState('');

  // End Event modal state (A24)
  const [endingEvent, setEndingEvent] = useState<EventRow | null>(null);
  const [endToDate, setEndToDate] = useState(todayISO());

  // PDF Preview state (A25)
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfFilename, setPdfFilename] = useState('phieu-khai-bao.pdf');

  const { data: residentsPage } = useQuery({
    queryKey: ['residents', 'all'],
    queryFn: () => residencyService.getResidents({ page: 0, size: 100 }),
  });

  const { data: apartmentsPage } = useQuery({
    queryKey: ['apartments', 'all'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
  });

  const resMap = new Map((residentsPage?.items ?? []).map((r) => [r.id, r]));
  const aptMap = new Map((apartmentsPage?.items ?? []).map((a) => [a.id, a.code]));

  const { data: eventsPage, isLoading } = useQuery({
    queryKey: ['residency-events', { eventTypeFilter, apartmentFilter, page, size }],
    queryFn: () =>
      residencyService.getResidencyEvents({
        eventType: eventTypeFilter || undefined,
        apartmentId: apartmentFilter ? Number(apartmentFilter) : undefined,
        page,
        size,
      }),
  });

  const recordMutation = useMutation({
    mutationFn: () =>
      residencyService.recordResidencyEvent(residentId, {
        eventType,
        fromDate,
        reason: reason.trim(),
        toDate: eventType !== 'MOVE' && toDate ? toDate : undefined,
        destinationApartmentId:
          eventType === 'MOVE' && moveScope === 'internal' ? destAptId : undefined,
        destinationRelationship:
          eventType === 'MOVE' && moveScope === 'internal' ? destRel : undefined,
        replacementRepresentative:
          eventType === 'MOVE' && needReplRep
            ? {
                residentName: replName.trim(),
                cccd: normalizeCCCD(replCccd),
                phone: replPhone.trim(),
              }
            : undefined,
      }),
    onSuccess: () => {
      toast.success('Đã ghi nhận biến động cư trú');
      qc.invalidateQueries({ queryKey: ['residency-events'] });
      qc.invalidateQueries({ queryKey: ['residents'] });
      setRecordOpen(false);
      setReason('');
      setToDate('');
    },
  });

  const endMutation = useMutation({
    mutationFn: () => residencyService.endResidencyEvent(endingEvent!.id, { toDate: endToDate }),
    onSuccess: () => {
      toast.success('Đã ghi nhận ngày kết thúc sự kiện');
      qc.invalidateQueries({ queryKey: ['residency-events'] });
      qc.invalidateQueries({ queryKey: ['residents'] });
      setEndingEvent(null);
    },
  });

  const handlePreviewDeclaration = async (ev: EventRow) => {
    const blob = await residencyService.getDeclarationPdf(ev.id);
    setPdfTitle(`Phiếu khai báo #${ev.id} · ${RESIDENCY_EVENT_LABELS[ev.eventType].label}`);
    setPdfFilename(`phieu-khai-bao-${ev.id}.pdf`);
    setPdfBlob(blob);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Biến động cư trú</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ghi nhận tạm trú, tạm vắng, chuyển căn/chuyển đi, kết thúc sự kiện và in phiếu khai báo PDF (A22–A25)
          </p>
        </div>
        <button type="button" onClick={() => setRecordOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Ghi nhận biến động
        </button>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          value={eventTypeFilter}
          onChange={(e) => {
            setEventTypeFilter(e.target.value as ResidencyEventType | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả loại biến động</option>
          <option value="TEMPORARY">Tạm trú (TEMPORARY)</option>
          <option value="ABSENT">Tạm vắng (ABSENT)</option>
          <option value="MOVE">Chuyển đi / Chuyển căn (MOVE)</option>
        </select>
        <select
          value={apartmentFilter}
          onChange={(e) => {
            setApartmentFilter(e.target.value);
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả căn hộ</option>
          {(apartmentsPage?.items ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.code}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Cư dân</th>
                <th className="bm-th">Căn nguồn</th>
                <th className="bm-th">Loại biến động</th>
                <th className="bm-th">Từ ngày</th>
                <th className="bm-th">Đến ngày</th>
                <th className="bm-th">Lý do</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="bm-td text-center py-8 text-slate-400">
                    Đang tải lịch sử biến động...
                  </td>
                </tr>
              ) : !eventsPage?.items.length ? (
                <tr>
                  <td colSpan={7} className="bm-td text-center py-8 text-slate-400">
                    Chưa có sự kiện biến động cư trú nào.
                  </td>
                </tr>
              ) : (
                eventsPage.items.map((ev) => {
                  const resident = resMap.get(ev.residentId);
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="bm-td">
                        <div className="font-medium text-slate-900">
                          {resident?.fullName ?? `Cư dân #${ev.residentId}`}
                        </div>
                        {resident && (
                          <div className="text-xs font-mono text-slate-500">{resident.cccd}</div>
                        )}
                      </td>
                      <td className="bm-td font-semibold text-indigo-800">
                        {aptMap.get(ev.apartmentId) ?? `#${ev.apartmentId}`}
                        {ev.destinationApartmentId && (
                          <span className="text-xs font-normal text-slate-500">
                            {' '}
                            → {aptMap.get(ev.destinationApartmentId) ?? `#${ev.destinationApartmentId}`}
                          </span>
                        )}
                      </td>
                      <td className="bm-td">
                        <Badge meta={RESIDENCY_EVENT_LABELS[ev.eventType]} />
                      </td>
                      <td className="bm-td tabular-nums">{formatDate(ev.fromDate)}</td>
                      <td className="bm-td tabular-nums">
                        {ev.toDate ? formatDate(ev.toDate) : <span className="text-amber-600 font-medium">Đang hiệu lực</span>}
                      </td>
                      <td className="bm-td max-w-xs truncate" title={ev.reason}>
                        {ev.reason}
                      </td>
                      <td className="bm-td text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {(ev.eventType === 'TEMPORARY' || ev.eventType === 'ABSENT') && !ev.toDate && (
                            <button
                              type="button"
                              onClick={() => {
                                setEndingEvent(ev);
                                setEndToDate(todayISO());
                              }}
                              className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                            >
                              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                              Kết thúc
                            </button>
                          )}
                          {(ev.eventType === 'TEMPORARY' || ev.eventType === 'ABSENT') && (
                            <button
                              type="button"
                              onClick={() => handlePreviewDeclaration(ev)}
                              className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                            >
                              <FileText className="h-3.5 w-3.5 text-indigo-600" />
                              In phiếu PDF
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {eventsPage && (
          <Pagination
            page={eventsPage.page}
            size={eventsPage.size}
            totalElements={eventsPage.totalElements}
            totalPages={eventsPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Modal Ghi nhận biến động (A22) */}
      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Ghi nhận biến động cư trú (A22)"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setRecordOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={
                recordMutation.isPending ||
                !residentId ||
                !reason.trim() ||
                (eventType === 'MOVE' && moveScope === 'internal' && !destAptId)
              }
              onClick={() => recordMutation.mutate()}
              className="bm-btn-primary"
            >
              Ghi nhận biến động
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="bm-label">Cư dân *</label>
              <select
                value={residentId}
                onChange={(e) => setResidentId(Number(e.target.value))}
                className="bm-select"
              >
                <option value={0}>-- Chọn cư dân --</option>
                {(residentsPage?.items ?? []).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} ({aptMap.get(r.apartmentId)}) · {r.cccd}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="bm-label">Loại biến động *</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as ResidencyEventType)}
                className="bm-select"
              >
                <option value="TEMPORARY">Khai báo tạm trú (TEMPORARY)</option>
                <option value="ABSENT">Khai báo tạm vắng (ABSENT)</option>
                <option value="MOVE">Chuyển đi / Chuyển căn (MOVE)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="bm-label">Từ ngày (fromDate) *</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="bm-input" />
            </div>
            {eventType !== 'MOVE' && (
              <div>
                <label className="bm-label">Đến ngày dự kiến (toDate - tùy chọn)</label>
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="bm-input" />
              </div>
            )}
          </div>

          {eventType === 'MOVE' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    checked={moveScope === 'external'}
                    onChange={() => setMoveScope('external')}
                  />
                  Chuyển ra ngoài tòa nhà
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    checked={moveScope === 'internal'}
                    onChange={() => setMoveScope('internal')}
                  />
                  Chuyển nội bộ sang căn khác
                </label>
              </div>

              {moveScope === 'internal' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="bm-label">Căn hộ đích (destinationApartmentId) *</label>
                    <select
                      value={destAptId}
                      onChange={(e) => setDestAptId(Number(e.target.value))}
                      className="bm-select"
                    >
                      <option value={0}>-- Chọn căn đích --</option>
                      {(apartmentsPage?.items ?? [])
                        .filter((a) => a.id !== resMap.get(residentId)?.apartmentId)
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code} (Tầng {a.floor})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="bm-label">Quan hệ tại căn đích *</label>
                    <select
                      value={destRel}
                      onChange={(e) => setDestRel(e.target.value as Relationship)}
                      className="bm-select"
                    >
                      {Object.entries(RELATIONSHIP_LABELS).map(([k, l]) => (
                        <option key={k} value={k}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200/80">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needReplRep}
                    onChange={(e) => setNeedReplRep(e.target.checked)}
                  />
                  Chỉ định người đại diện thay thế cho sổ nguồn (replacementRepresentative)
                </label>
                {needReplRep && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5">
                    <input value={replName} onChange={(e) => setReplName(e.target.value)} className="bm-input" placeholder="Họ tên đại diện *" />
                    <input value={replCccd} onChange={(e) => setReplCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" placeholder="CCCD 12 số *" />
                    <input value={replPhone} onChange={(e) => setReplPhone(e.target.value)} className="bm-input" placeholder="SĐT *" />
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="bm-label">Lý do biến động *</label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="bm-input"
              placeholder="Ghi rõ lý do tạm trú, tạm vắng hoặc chuyển đi..."
            />
          </div>
        </div>
      </Modal>

      {/* Modal Kết thúc sự kiện (A24) */}
      <Modal
        open={!!endingEvent}
        onClose={() => setEndingEvent(null)}
        title="Kết thúc sự kiện tạm trú / tạm vắng (A24)"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setEndingEvent(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={endMutation.isPending || !endToDate}
              onClick={() => endMutation.mutate()}
              className="bm-btn-primary"
            >
              Xác nhận kết thúc
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Ngày bắt đầu: <strong>{formatDate(endingEvent?.fromDate)}</strong>. Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.
          </p>
          <div>
            <label className="bm-label">Ngày kết thúc thực tế (toDate) *</label>
            <input
              type="date"
              min={endingEvent?.fromDate}
              value={endToDate}
              onChange={(e) => setEndToDate(e.target.value)}
              className="bm-input"
            />
          </div>
        </div>
      </Modal>

      {/* PDF Preview Modal (A25) */}
      <PdfPreviewModal
        open={!!pdfBlob}
        onClose={() => setPdfBlob(null)}
        title={pdfTitle}
        filename={pdfFilename}
        blob={pdfBlob}
      />
    </div>
  );
};
