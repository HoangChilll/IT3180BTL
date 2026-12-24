import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { residencyApi } from '@/features/residency/api';
import type { EventRow, Relationship, ResidencyEventType } from '@/features/residency/types';
import { RELATIONSHIP_LABELS, RESIDENCY_EVENT_LABELS } from '@/lib/labels';
import { formatDate, normalizeCCCD, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PdfPreviewModal } from '@/components/ui/PdfPreviewModal';
import { ApartmentSelect } from '@/features/residency/ApartmentSelect';
import { useApartments, useResidents } from '@/features/residency/useDirectory';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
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

  const { residents, residentById: resMap } = useResidents();
  const { codeById: aptMap } = useApartments();

  const { data: eventsPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['residency-events', { eventTypeFilter, apartmentFilter, page, size }],
    queryFn: () =>
      residencyApi.getResidencyEvents({
        eventType: eventTypeFilter || undefined,
        apartmentId: apartmentFilter ? Number(apartmentFilter) : undefined,
        page,
        size,
      }),
  });

  // Không giữ lại người và số liệu của lần ghi trước, tránh ghi nhầm sang người khác
  const resetRecordForm = () => {
    setResidentId(0);
    setFromDate(todayISO());
    setToDate('');
    setReason('');
    setMoveScope('external');
    setDestAptId(0);
    setDestRel('OTHER');
    setNeedReplRep(false);
    setReplName('');
    setReplCccd('');
    setReplPhone('');
  };

  const datesInvalid = !fromDate || (eventType !== 'MOVE' && !!toDate && toDate < fromDate);
  const replacementInvalid =
    eventType === 'MOVE' && needReplRep && (!replName.trim() || replCccd.length !== 12 || !replPhone.trim());

  const recordMutation = useMutation({
    mutationFn: () =>
      residencyApi.recordResidencyEvent(residentId, {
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
      qc.invalidateQueries({ queryKey: ['apartments'] });
      qc.invalidateQueries({ queryKey: ['apartment'] });
      qc.invalidateQueries({ queryKey: ['household-book'] });
      qc.invalidateQueries({ queryKey: ['residency-roster'] });
      setRecordOpen(false);
      resetRecordForm();
    },
  });

  const endMutation = useMutation({
    mutationFn: () => residencyApi.endResidencyEvent(endingEvent!.id, { toDate: endToDate }),
    onSuccess: () => {
      toast.success('Đã ghi nhận ngày kết thúc');
      qc.invalidateQueries({ queryKey: ['residency-events'] });
      qc.invalidateQueries({ queryKey: ['residents'] });
      qc.invalidateQueries({ queryKey: ['residency-roster'] });
      setEndingEvent(null);
    },
  });

  const handlePreviewDeclaration = async (ev: EventRow) => {
    const blob = await residencyApi.getDeclarationPdf(ev.id).catch(() => null);
    if (!blob) return;
    setPdfTitle(`Phiếu khai báo ${RESIDENCY_EVENT_LABELS[ev.eventType].label.toLowerCase()} số ${ev.id}`);
    setPdfFilename(`phieu-khai-bao-${ev.id}.pdf`);
    setPdfBlob(blob);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Biến động cư trú</h1>
          <p className="bm-page-subtitle">
            Tạm trú, tạm vắng, chuyển căn và chuyển đi của cư dân.
          </p>
        </div>
        <button type="button" onClick={() => setRecordOpen(true)} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Ghi nhận biến động
        </button>
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-3 gap-3">
        <select
          value={eventTypeFilter}
          onChange={(e) => {
            setEventTypeFilter(e.target.value as ResidencyEventType | '');
            setPage(0);
          }}
          className="bm-select"
        >
          <option value="">Tất cả loại biến động</option>
          <option value="TEMPORARY">Tạm trú</option>
          <option value="ABSENT">Tạm vắng</option>
          <option value="MOVE">Chuyển đi, chuyển căn</option>
        </select>
        <ApartmentSelect
          value={apartmentFilter}
          onChange={(id) => {
            setApartmentFilter(id ? String(id) : '');
            setPage(0);
          }}
          placeholder="Tất cả căn hộ"
        />
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Cư dân</th>
                <th className="bm-th">Căn hộ</th>
                <th className="bm-th">Loại biến động</th>
                <th className="bm-th">Từ ngày</th>
                <th className="bm-th">Đến ngày</th>
                <th className="bm-th">Lý do</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!eventsPage?.items.length ? (
                <TableStatus colSpan={7} loading={isLoading} error={isError} empty="Chưa có sự kiện biến động cư trú nào." onRetry={refetch} />
              ) : (
                eventsPage.items.map((ev) => {
                  const resident = resMap.get(ev.residentId);
                  return (
                    <tr key={ev.id}>
                      <td className="bm-td">
                        <div className="font-medium text-ink-900">
                          {resident?.fullName ?? `Cư dân #${ev.residentId}`}
                        </div>
                        {resident && (
                          <div className="text-xs tabular-nums text-ink-500">{resident.cccd}</div>
                        )}
                      </td>
                      <td className="bm-td font-semibold">
                        {aptMap.get(ev.apartmentId) ?? `#${ev.apartmentId}`}
                        {ev.destinationApartmentId && (
                          <span className="text-xs font-normal text-ink-500">
                            {' '}
                            sang {aptMap.get(ev.destinationApartmentId) ?? `#${ev.destinationApartmentId}`}
                          </span>
                        )}
                      </td>
                      <td className="bm-td">
                        <Badge meta={RESIDENCY_EVENT_LABELS[ev.eventType]} />
                      </td>
                      <td className="bm-td tabular-nums">{formatDate(ev.fromDate)}</td>
                      <td className="bm-td tabular-nums">
                        {ev.toDate ? formatDate(ev.toDate) : <span className="text-warn-600 font-medium">Đang hiệu lực</span>}
                      </td>
                      <td className="bm-td max-w-xs truncate" title={ev.reason}>
                        {ev.reason}
                      </td>
                      <td className="bm-td text-right">
                        <div className="inline-flex items-center gap-1">
                          {(ev.eventType === 'TEMPORARY' || ev.eventType === 'ABSENT') && !ev.toDate && (
                            <button
                              type="button"
                              onClick={() => {
                                setEndingEvent(ev);
                                setEndToDate(todayISO());
                              }}
                              className="bm-row-action"
                            >
                              Kết thúc
                            </button>
                          )}
                          {(ev.eventType === 'TEMPORARY' || ev.eventType === 'ABSENT') && (
                            <button
                              type="button"
                              onClick={() => handlePreviewDeclaration(ev)}
                              className="bm-row-action"
                            >
                              In phiếu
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
        title="Ghi nhận biến động cư trú"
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
                datesInvalid ||
                replacementInvalid ||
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
            <Field label="Cư dân *">
              <SearchSelect
                options={residents.filter((r) => r.residencyStatus !== 'MOVED_OUT').map((r) => ({
                  value: r.id,
                  label: `${r.fullName} (${aptMap.get(r.apartmentId) ?? '—'}), ${r.cccd}`,
                }))}
                value={residentId}
                onChange={setResidentId}
                placeholder="Tìm theo họ tên, căn hộ hoặc CCCD"
              />
            </Field>
            <Field label="Loại biến động *">
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as ResidencyEventType)}
                className="bm-select"
              >
                <option value="TEMPORARY">Tạm trú</option>
                <option value="ABSENT">Tạm vắng</option>
                <option value="MOVE">Chuyển đi, chuyển căn</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Từ ngày *">
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="bm-input" />
            </Field>
            {eventType !== 'MOVE' && (
              <Field label="Đến ngày (nếu đã biết)">
                <input type="date" min={fromDate} value={toDate} onChange={(e) => setToDate(e.target.value)} className="bm-input" />
              </Field>
            )}
          </div>

          {eventType === 'MOVE' && (
            <div className="rounded-md border border-ink-200 bg-ink-50/70 p-3.5 space-y-3">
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
                  <Field label="Căn hộ đích *">
                    <ApartmentSelect
                      value={destAptId}
                      onChange={setDestAptId}
                      excludeId={resMap.get(residentId)?.apartmentId}
                      placeholder="Chọn căn đích"
                    />
                  </Field>
                  <Field label="Quan hệ tại căn đích *">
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
                  </Field>
                </div>
              )}

              <div className="pt-2 border-t border-ink-200/80">
                <label className="flex items-center gap-2 text-xs font-medium text-ink-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needReplRep}
                    onChange={(e) => setNeedReplRep(e.target.checked)}
                  />
                  Chỉ định người đại diện thay thế cho sổ nguồn
                </label>
                {needReplRep && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5">
                    <input value={replName} onChange={(e) => setReplName(e.target.value)} className="bm-input" placeholder="Họ tên đại diện *" aria-label="Họ tên đại diện" />
                    <input value={replCccd} onChange={(e) => setReplCccd(normalizeCCCD(e.target.value))} className="bm-input tabular-nums" placeholder="CCCD 12 số *" aria-label="CCCD 12 số" />
                    <input value={replPhone} onChange={(e) => setReplPhone(e.target.value)} className="bm-input" placeholder="SĐT *" aria-label="SĐT" />
                  </div>
                )}
              </div>
            </div>
          )}

          <Field label="Lý do biến động *">
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="bm-input"
              placeholder="Ví dụ: đi công tác dài ngày"
            />
          </Field>
        </div>
      </Modal>

      {/* Modal Kết thúc sự kiện (A24) */}
      <Modal
        open={!!endingEvent}
        onClose={() => setEndingEvent(null)}
        title="Kết thúc tạm trú, tạm vắng"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setEndingEvent(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={endMutation.isPending || !endToDate || endToDate < (endingEvent?.fromDate ?? '')}
              onClick={() => endMutation.mutate()}
              className="bm-btn-primary"
            >
              Xác nhận kết thúc
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-ink-600">
            Ngày bắt đầu: <strong>{formatDate(endingEvent?.fromDate)}</strong>. Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.
          </p>
          <Field label="Ngày kết thúc thực tế *">
            <input
              type="date"
              min={endingEvent?.fromDate}
              value={endToDate}
              onChange={(e) => setEndToDate(e.target.value)}
              className="bm-input"
            />
          </Field>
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
