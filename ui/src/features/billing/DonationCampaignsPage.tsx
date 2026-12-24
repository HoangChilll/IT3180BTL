import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { billingApi } from '@/features/billing/api';
import type { Campaign, CampaignStatus } from '@/features/billing/types';
import { CAMPAIGN_STATUS_LABELS } from '@/lib/labels';
import { formatDate, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Field } from '@/components/ui/Field';
import { TableStatus } from '@/components/ui/TableStatus';
import { toast } from '@/lib/toast';

export const DonationCampaignsPage: React.FC = () => {
  const qc = useQueryClient();
  const [status, setStatus] = useState<CampaignStatus | ''>('');
  const [activeOn, setActiveOn] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [closingTarget, setClosingTarget] = useState<Campaign | null>(null);

  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());

  const { data: campaignsPage, isLoading, isError, refetch } = useQuery({
    queryKey: ['campaigns', { status, activeOn, page, size }],
    queryFn: () =>
      billingApi.getCampaigns({
        status: status || undefined,
        activeOn: activeOn || undefined,
        page,
        size,
      }),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPurpose('');
    setOrganizer('');
    setStartDate(todayISO());
    setEndDate(todayISO());
    setFormOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    setName(c.name);
    setPurpose(c.purpose);
    setOrganizer(c.organizer);
    setStartDate(c.startDate);
    setEndDate(c.endDate);
    setFormOpen(true);
  };

  const dateInvalid = !startDate || !endDate || endDate < startDate;

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? billingApi.updateCampaign(editing.id, {
            name: name.trim(),
            purpose: purpose.trim(),
            organizer: organizer.trim(),
            startDate,
            endDate,
          })
        : billingApi.createCampaign({
            name: name.trim(),
            purpose: purpose.trim(),
            organizer: organizer.trim(),
            startDate,
            endDate,
          }),
    onSuccess: () => {
      toast.success(editing ? 'Đã cập nhật đợt đóng góp' : 'Đã tạo đợt đóng góp mới');
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      setFormOpen(false);
    },
  });

  const closeMutation = useMutation({
    mutationFn: (id: number) => billingApi.updateCampaign(id, { status: 'CLOSED' }),
    onSuccess: () => {
      toast.success('Đã đóng đợt đóng góp', 'Đợt này sẽ không tiếp nhận thêm khoản thu mới.');
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      setClosingTarget(null);
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="bm-page-title">Đợt đóng góp tự nguyện</h1>
          <p className="bm-page-subtitle">
            Các đợt vận động, thời hạn tiếp nhận và đơn vị phát động.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Tạo đợt đóng góp
        </button>
      </div>

      {/* Filters */}
      <div className="bm-filters sm:grid-cols-3 gap-3">
        <Field label="Trạng thái đợt">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as CampaignStatus | '');
              setPage(0);
            }}
            className="bm-select"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang mở</option>
            <option value="CLOSED">Đã đóng</option>
          </select>
        </Field>
        <Field label="Đang mở vào ngày">
          <input
            type="date"
            value={activeOn}
            onChange={(e) => {
              setActiveOn(e.target.value);
              setPage(0);
            }}
            className="bm-input"
          />
        </Field>
      </div>

      {/* Table */}
      <div className="bm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="bm-th">Tên đợt đóng góp</th>
                <th className="bm-th">Đơn vị phát động</th>
                <th className="bm-th">Thời hạn</th>
                <th className="bm-th">Trạng thái</th>
                <th className="bm-th text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!campaignsPage?.items.length ? (
                <TableStatus colSpan={5} loading={isLoading} error={isError} empty="Không có đợt đóng góp nào." onRetry={refetch} />
              ) : (
                campaignsPage.items.map((c) => (
                  <tr key={c.id}>
                    <td className="bm-td">
                      <div className="font-semibold text-ink-900">{c.name}</div>
                      <div className="text-xs text-ink-500 mt-0.5 max-w-md">{c.purpose}</div>
                    </td>
                    <td className="bm-td text-ink-700">{c.organizer}</td>
                    <td className="bm-td tabular-nums">
                      {formatDate(c.startDate)} đến {formatDate(c.endDate)}
                    </td>
                    <td className="bm-td">
                      <Badge meta={CAMPAIGN_STATUS_LABELS[c.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="bm-row-action"
                        >
                          Sửa
                        </button>
                        {c.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => setClosingTarget(c)}
                            className="bm-row-action-danger"
                          >
                            Đóng đợt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {campaignsPage && (
          <Pagination
            page={campaignsPage.page}
            size={campaignsPage.size}
            totalElements={campaignsPage.totalElements}
            totalPages={campaignsPage.totalPages}
            onPageChange={setPage}
            onSizeChange={(s) => {
              setSize(s);
              setPage(0);
            }}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Cập nhật đợt đóng góp' : 'Tạo đợt đóng góp mới'}
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending || !name.trim() || !purpose.trim() || !organizer.trim() || dateInvalid}
              onClick={() => saveMutation.mutate()}
              className="bm-btn-primary"
            >
              {editing ? 'Lưu thay đổi' : 'Tạo đợt đóng góp'}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field label="Tên đợt đóng góp *">
            <input value={name} onChange={(e) => setName(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Đơn vị phát động *">
            <input value={organizer} onChange={(e) => setOrganizer(e.target.value)} className="bm-input" />
          </Field>
          <Field label="Mục đích vận động *">
            <textarea rows={2} value={purpose} onChange={(e) => setPurpose(e.target.value)} className="bm-input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ngày bắt đầu *">
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bm-input" />
            </Field>
            <Field label="Ngày kết thúc *">
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bm-input" />
            </Field>
          </div>
          {dateInvalid && (
            <p className="text-xs text-bad-600">Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.</p>
          )}
        </div>
      </Modal>

      {/* Confirm Close Modal */}
      <Modal
        open={!!closingTarget}
        onClose={() => setClosingTarget(null)}
        title="Xác nhận đóng đợt đóng góp"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setClosingTarget(null)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={closeMutation.isPending}
              onClick={() => closingTarget && closeMutation.mutate(closingTarget.id)}
              className="bm-btn-danger"
            >
              Xác nhận đóng đợt
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          Bạn có chắc muốn đóng đợt <strong>{closingTarget?.name}</strong>? Sau khi đóng, quầy thu tiền sẽ không thể lập thêm khoản đóng góp cho đợt này.
        </p>
      </Modal>
    </div>
  );
};
