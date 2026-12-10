import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Pencil, Plus } from 'lucide-react';
import { billingService } from '@/services/billingService';
import type { Campaign, CampaignStatus } from '@/types/api';
import { CAMPAIGN_STATUS_LABELS } from '@/lib/labels';
import { formatDate, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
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

  const { data: campaignsPage, isLoading } = useQuery({
    queryKey: ['campaigns', { status, activeOn, page, size }],
    queryFn: () =>
      billingService.getCampaigns({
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

  const dateInvalid = endDate < startDate;

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? billingService.updateCampaign(editing.id, {
            name: name.trim(),
            purpose: purpose.trim(),
            organizer: organizer.trim(),
            startDate,
            endDate,
          })
        : billingService.createCampaign({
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
    mutationFn: (id: number) => billingService.updateCampaign(id, { status: 'CLOSED' }),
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
          <h1 className="text-xl font-bold text-slate-900">Đợt đóng góp tự nguyện (B03–B06)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý các quỹ vận động, thời hạn tiếp nhận và đóng đợt khi kết thúc
          </p>
        </div>
        <button type="button" onClick={openCreate} className="bm-btn-primary">
          <Plus className="h-4 w-4" />
          Tạo đợt đóng góp mới
        </button>
      </div>

      {/* Filters */}
      <div className="bm-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="bm-label">Trạng thái đợt</label>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as CampaignStatus | '');
              setPage(0);
            }}
            className="bm-select"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang mở (ACTIVE)</option>
            <option value="CLOSED">Đã đóng (CLOSED)</option>
          </select>
        </div>
        <div>
          <label className="bm-label">Đang mở vào ngày (activeOn)</label>
          <input
            type="date"
            value={activeOn}
            onChange={(e) => {
              setActiveOn(e.target.value);
              setPage(0);
            }}
            className="bm-input"
          />
        </div>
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
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="bm-td text-center py-8 text-slate-400">
                    Đang tải danh sách đợt đóng góp...
                  </td>
                </tr>
              ) : !campaignsPage?.items.length ? (
                <tr>
                  <td colSpan={5} className="bm-td text-center py-8 text-slate-400">
                    Không có đợt đóng góp nào.
                  </td>
                </tr>
              ) : (
                campaignsPage.items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="bm-td">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5 max-w-md">{c.purpose}</div>
                    </td>
                    <td className="bm-td text-slate-700">{c.organizer}</td>
                    <td className="bm-td tabular-nums text-xs">
                      {formatDate(c.startDate)} → {formatDate(c.endDate)}
                    </td>
                    <td className="bm-td">
                      <Badge meta={CAMPAIGN_STATUS_LABELS[c.status]} />
                    </td>
                    <td className="bm-td text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="bm-btn-secondary !px-2.5 !py-1.5 text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Sửa
                        </button>
                        {c.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => setClosingTarget(c)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <Lock className="h-3.5 w-3.5" />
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
        title={editing ? 'Cập nhật đợt đóng góp (B06)' : 'Tạo đợt đóng góp mới (B05)'}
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
          <div>
            <label className="bm-label">Tên đợt đóng góp *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Đơn vị phát động *</label>
            <input value={organizer} onChange={(e) => setOrganizer(e.target.value)} className="bm-input" />
          </div>
          <div>
            <label className="bm-label">Mục đích vận động *</label>
            <textarea rows={2} value={purpose} onChange={(e) => setPurpose(e.target.value)} className="bm-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="bm-label">Ngày bắt đầu *</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Ngày kết thúc *</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bm-input" />
            </div>
          </div>
          {dateInvalid && (
            <p className="text-xs text-rose-600">Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.</p>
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
              Xác nhận đóng đợt (CLOSED)
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-700">
          Bạn có chắc muốn đóng đợt <strong>{closingTarget?.name}</strong>? Sau khi đóng, quầy thu tiền sẽ không thể lập thêm khoản đóng góp cho đợt này.
        </p>
      </Modal>
    </div>
  );
};
