import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  GitFork,
  History,
  Info,
  Plus,
  Save,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useRole } from '@/context/RoleContext';
import { canCollect, canManageResidency } from '@/lib/permissions';
import { residencyService } from '@/services/residencyService';
import type {
  ApartmentStatus,
  ApartmentType,
  EntryStatus,
  Gender,
  MemberRelation,
  Relationship,
} from '@/types/api';
import { APARTMENT_STATUS_LABELS, RELATIONSHIP_LABELS } from '@/lib/labels';
import { formatArea, formatDate, normalizeCCCD, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/lib/toast';

type DetailTab = 'general' | 'books' | 'representatives';

export const ApartmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const apartmentId = Number(id);
  const qc = useQueryClient();
  const { role } = useRole();
  // Kế toán và thủ quỹ chỉ xem hồ sơ căn; sổ hộ và dữ liệu cá nhân cư dân thuộc cán bộ dân cư
  const mayManage = canManageResidency(role);

  const [activeTab, setActiveTab] = useState<DetailTab>('general');
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [bookAsOf, setBookAsOf] = useState(todayISO());

  // Modals state
  const [openBookModal, setOpenBookModal] = useState(false);
  const [closeBookModal, setCloseBookModal] = useState(false);
  const [changeRepModal, setChangeRepModal] = useState(false);
  const [splitModal, setSplitModal] = useState(false);
  const [addMemberModal, setAddMemberModal] = useState(false);

  // A08 · Chi tiết căn hộ
  const { data: apartment, isLoading } = useQuery({
    queryKey: ['apartment', apartmentId],
    queryFn: () => residencyService.getApartmentDetail(apartmentId),
    enabled: !!apartmentId,
  });

  // A11 · Danh sách sổ hộ khẩu
  const { data: booksPage } = useQuery({
    queryKey: ['apartment', apartmentId, 'books'],
    queryFn: () => residencyService.getHouseholdBooks(apartmentId, { page: 0, size: 50 }),
    enabled: !!apartmentId && mayManage,
  });

  // Tự chọn sổ đầu tiên đang mở
  useEffect(() => {
    if (!selectedBookId && booksPage?.items.length) {
      const openOne = booksPage.items.find((b) => !b.closedOn) || booksPage.items[0];
      setSelectedBookId(openOne.id);
    }
  }, [booksPage, selectedBookId]);

  // A12 · Chi tiết sổ theo ngày asOf
  const { data: bookDetail } = useQuery({
    queryKey: ['household-book', selectedBookId, bookAsOf],
    queryFn: () => residencyService.getHouseholdBookDetail(selectedBookId!, bookAsOf),
    enabled: !!selectedBookId,
  });

  // A15 · Lịch sử người đại diện
  const { data: repsPage } = useQuery({
    queryKey: ['apartment', apartmentId, 'representatives'],
    queryFn: () => residencyService.getRepresentatives(apartmentId, { page: 0, size: 50 }),
    enabled: !!apartmentId && mayManage,
  });

  // Danh sách căn hộ khác (cho Tách sổ A17) & cư dân (cho A20)
  const { data: allApts } = useQuery({
    queryKey: ['apartments', 'all-for-select'],
    queryFn: () => residencyService.getApartments({ page: 0, size: 100 }),
    enabled: mayManage,
  });

  const { data: allResidents } = useQuery({
    queryKey: ['residents', 'all-for-select'],
    queryFn: () => residencyService.getResidents({ page: 0, size: 100 }),
    enabled: mayManage,
  });

  // Form Tab 1: Sửa hồ sơ căn (A10)
  const [editCode, setEditCode] = useState('');
  const [editFloor, setEditFloor] = useState(1);
  const [editArea, setEditArea] = useState(75);
  const [editType, setEditType] = useState<ApartmentType>('2PN');
  const [editStatus, setEditStatus] = useState<ApartmentStatus>('VACANT');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    if (apartment) {
      setEditCode(apartment.code);
      setEditFloor(apartment.floor);
      setEditArea(apartment.area);
      setEditType(apartment.apartmentType);
      setEditStatus(apartment.status);
      setEditNotes(apartment.notes ?? '');
    }
  }, [apartment]);

  const updateAptMutation = useMutation({
    mutationFn: () =>
      residencyService.updateApartment(apartmentId, {
        code: editCode,
        floor: editFloor,
        area: editArea,
        apartmentType: editType,
        status: editStatus,
        notes: editNotes || null,
      }),
    onSuccess: () => {
      toast.success('Đã cập nhật hồ sơ căn hộ');
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId] });
      qc.invalidateQueries({ queryKey: ['apartments'] });
    },
  });

  // Form Mở sổ mới (A13)
  const [newBookNo, setNewBookNo] = useState('');
  const [newIssuedOn, setNewIssuedOn] = useState(todayISO());
  const [repName, setRepName] = useState('');
  const [repCccd, setRepCccd] = useState('');
  const [repPhone, setRepPhone] = useState('');
  const [repNote, setRepNote] = useState('');

  const openBookMutation = useMutation({
    mutationFn: () =>
      residencyService.openHouseholdBook(apartmentId, {
        bookNo: newBookNo.trim(),
        issuedOn: newIssuedOn,
        representative: {
          residentName: repName.trim(),
          cccd: normalizeCCCD(repCccd),
          phone: repPhone.trim(),
          note: repNote.trim() || undefined,
        },
      }),
    onSuccess: (created) => {
      toast.success('Đã mở sổ hộ khẩu mới', `Số sổ ${created.bookNo}`);
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId] });
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId, 'books'] });
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId, 'representatives'] });
      setSelectedBookId(created.id);
      setOpenBookModal(false);
      setNewBookNo('');
      setRepName('');
      setRepCccd('');
      setRepPhone('');
      setRepNote('');
    },
  });

  // Form Đóng sổ (A14)
  const [closedOn, setClosedOn] = useState(todayISO());
  const closeBookMutation = useMutation({
    mutationFn: () => residencyService.updateHouseholdBook(selectedBookId!, { closedOn }),
    onSuccess: () => {
      toast.success('Đã đóng sổ hộ khẩu');
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId, 'books'] });
      qc.invalidateQueries({ queryKey: ['household-book', selectedBookId] });
      setCloseBookModal(false);
    },
  });

  // Form Đổi người đại diện (A16)
  const [chDate, setChDate] = useState(todayISO());
  const [chName, setChName] = useState('');
  const [chCccd, setChCccd] = useState('');
  const [chPhone, setChPhone] = useState('');
  const [chNote, setChNote] = useState('');
  const [memberRels, setMemberRels] = useState<Record<number, Relationship>>({});

  const openChangeRep = () => {
    const map: Record<number, Relationship> = {};
    bookDetail?.members.forEach((m) => {
      map[m.residentId] = m.relationship;
    });
    setMemberRels(map);
    setChangeRepModal(true);
  };

  const changeRepMutation = useMutation({
    mutationFn: () => {
      const relList: MemberRelation[] = Object.entries(memberRels).map(([rid, rel]) => ({
        residentId: Number(rid),
        relationship: rel,
      }));
      return residencyService.changeRepresentative(selectedBookId!, {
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
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId] });
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId, 'representatives'] });
      qc.invalidateQueries({ queryKey: ['household-book', selectedBookId] });
      setChangeRepModal(false);
    },
  });

  // Form Tách sổ hộ khẩu (A17)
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
  const currentRepName = bookDetail?.representative?.residentName;
  const movingCurrentRep =
    !!currentRepName &&
    (bookDetail?.members ?? []).some(
      (m) => splitSelectedIds.includes(m.residentId) && m.fullName === currentRepName,
    );
  const remainingCount = (bookDetail?.members.length ?? 0) - splitSelectedIds.length;
  const needsReplacementRep = movingCurrentRep && remainingCount > 0;

  const splitMutation = useMutation({
    mutationFn: () =>
      residencyService.splitHouseholdBook(selectedBookId!, {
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
      qc.invalidateQueries({ queryKey: ['household-book', selectedBookId] });
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId] });
      qc.invalidateQueries({ queryKey: ['apartments'] });
      setSplitModal(false);
      setSplitSelectedIds([]);
    },
  });

  // Form Thêm nhân khẩu vào sổ (A20)
  const [memberMode, setMemberMode] = useState<'existing' | 'new'>('new');
  const [existingResId, setExistingResId] = useState<number>(0);
  const [addFromDate, setAddFromDate] = useState(todayISO());
  const [addRel, setAddRel] = useState<Relationship>('CHILD');
  const [addStatus, setAddStatus] = useState<EntryStatus>('PERMANENT');
  const [newResName, setNewResName] = useState('');
  const [newResCccd, setNewResCccd] = useState('');
  const [newResDob, setNewResDob] = useState('2000-01-01');
  const [newResGender, setNewResGender] = useState<Gender>('MALE');
  const [newResPhone, setNewResPhone] = useState('');
  const [newResOcc, setNewResOcc] = useState('');

  const addMemberMutation = useMutation({
    mutationFn: () =>
      residencyService.addMemberToBook(
        selectedBookId!,
        memberMode === 'existing'
          ? {
              fromDate: addFromDate,
              relationship: addRel,
              residencyStatus: addStatus,
              residentId: existingResId,
            }
          : {
              fromDate: addFromDate,
              relationship: addRel,
              residencyStatus: addStatus,
              newResident: {
                fullName: newResName.trim(),
                cccd: normalizeCCCD(newResCccd),
                dob: newResDob,
                gender: newResGender,
                phone: newResPhone.trim() || undefined,
                occupation: newResOcc.trim() || undefined,
              },
            },
      ),
    onSuccess: () => {
      toast.success('Đã thêm nhân khẩu vào sổ hộ khẩu');
      qc.invalidateQueries({ queryKey: ['household-book', selectedBookId] });
      qc.invalidateQueries({ queryKey: ['apartment', apartmentId] });
      qc.invalidateQueries({ queryKey: ['residents'] });
      setAddMemberModal(false);
      setNewResName('');
      setNewResCccd('');
    },
  });

  if (isLoading || !apartment) {
    return <div className="p-8 text-center text-slate-400">Đang tải hồ sơ căn hộ...</div>;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/residency/apartments" className="bm-btn-secondary !px-2.5 !py-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="bm-page-title">Căn hộ {apartment.code}</h1>
              <Badge meta={APARTMENT_STATUS_LABELS[apartment.status]} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tầng {apartment.floor} · {apartment.apartmentType} · {formatArea(apartment.area)} ·{' '}
              Đại diện: <span className="font-medium text-slate-700">{apartment.representativeName ?? 'Chưa có'}</span>
            </p>
          </div>
        </div>
        {canCollect(role) && (
          <Link
            to={`/collections/counter?code=${encodeURIComponent(apartment.code)}`}
            className="bm-btn-primary"
          >
            Tra nợ & Thu tiền căn này
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1">
        {[
          { key: 'general', label: 'Thông tin chung', icon: Info },
          { key: 'books', label: 'Sổ hộ khẩu & Thành viên', icon: BookOpen },
          { key: 'representatives', label: 'Lịch sử người đại diện', icon: History },
        ]
          .filter((t) => t.key === 'general' || mayManage)
          .map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as DetailTab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
                active
                  ? 'border-indigo-700 text-indigo-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Thông tin chung (A08, A10) */}
      {activeTab === 'general' && (
        <div className="bm-card p-6 max-w-3xl space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Hồ sơ căn hộ</h2>
          <fieldset disabled={!mayManage} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="bm-label">Mã căn hộ</label>
                <input value={editCode} onChange={(e) => setEditCode(e.target.value)} className="bm-input" />
              </div>
              <div>
                <label className="bm-label">Tầng (1–30)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={editFloor}
                  onChange={(e) => setEditFloor(Number(e.target.value))}
                  className="bm-input"
                />
              </div>
              <div>
                <label className="bm-label">Diện tích (m²)</label>
                <input
                  type="number"
                  step="0.1"
                  min={30}
                  max={250}
                  value={editArea}
                  onChange={(e) => setEditArea(Number(e.target.value))}
                  className="bm-input"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Lưu ý: Diện tích trên các hóa đơn đã lập trước đó vẫn giữ nguyên.
                </p>
              </div>
              <div>
                <label className="bm-label">Loại căn hộ</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value as ApartmentType)}
                  className="bm-select"
                >
                  <option value="1PN">1PN</option>
                  <option value="2PN">2PN</option>
                  <option value="3PN">3PN</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>
              <div>
                <label className="bm-label">Trạng thái sử dụng</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ApartmentStatus)}
                  className="bm-select"
                >
                  <option value="OCCUPIED">Đang ở</option>
                  <option value="VACANT">Đang trống</option>
                </select>
              </div>
            </div>
            <div>
              <label className="bm-label">Ghi chú</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="bm-input"
              />
            </div>
          </fieldset>
          {mayManage && (
            <div className="pt-2">
              <button
                type="button"
                disabled={updateAptMutation.isPending}
                onClick={() => updateAptMutation.mutate()}
                className="bm-btn-primary"
              >
                <Save className="h-4 w-4" />
                {updateAptMutation.isPending ? 'Đang lưu...' : 'Lưu cập nhật hồ sơ'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Sổ hộ khẩu (A11–A14, A17, A20) */}
      {activeTab === 'books' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Danh sách sổ của căn */}
          <div className="bm-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Danh sách sổ hộ khẩu</h2>
              <button
                type="button"
                disabled={(booksPage?.items ?? []).some((b) => !b.closedOn)}
                title={
                  (booksPage?.items ?? []).some((b) => !b.closedOn)
                    ? 'Mỗi căn hộ chỉ có tối đa 1 sổ đang mở (đóng sổ cũ trước khi mở sổ mới)'
                    : undefined
                }
                onClick={() => setOpenBookModal(true)}
                className="bm-btn-primary !px-2.5 !py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Mở sổ mới
              </button>
            </div>
            <div className="space-y-2">
              {!booksPage?.items.length ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  Căn hộ chưa có sổ hộ khẩu nào.
                </p>
              ) : (
                booksPage.items.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBookId(b.id)}
                    className={`w-full text-left rounded-xl border p-3 transition ${
                      selectedBookId === b.id
                        ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 text-sm">{b.bookNo}</span>
                      <Badge
                        label={b.closedOn ? 'Đã đóng' : 'Đang mở'}
                        tone={b.closedOn ? 'slate' : 'emerald'}
                      />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Cấp ngày: {formatDate(b.issuedOn)}
                      {b.closedOn && ` · Đóng: ${formatDate(b.closedOn)}`}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Chi tiết sổ đang chọn */}
          <div className="bm-card p-5 lg:col-span-2 space-y-4">
            {!bookDetail ? (
              <div className="text-center py-10 text-xs text-slate-400">
                Chọn một sổ hộ khẩu bên trái để xem chi tiết thành viên.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Sổ {bookDetail.bookNo}</h3>
                    <p className="text-xs text-slate-500">
                      Người đại diện hiệu lực:{' '}
                      <span className="font-semibold text-slate-800">
                        {bookDetail.representative
                          ? `${bookDetail.representative.residentName} (${bookDetail.representative.cccd})`
                          : 'Chưa có'}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-slate-500">Ngày chốt:</span>
                      <input
                        type="date"
                        value={bookAsOf}
                        onChange={(e) => setBookAsOf(e.target.value)}
                        className="bm-input !w-auto !py-1 !px-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Action buttons on open book */}
                {!bookDetail.closedOn && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddMemberModal(true)}
                      className="bm-btn-primary text-xs !py-1.5"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Thêm nhân khẩu
                    </button>
                    <button
                      type="button"
                      onClick={openChangeRep}
                      className="bm-btn-secondary text-xs !py-1.5"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Đổi người đại diện
                    </button>
                    <button
                      type="button"
                      disabled={bookDetail.members.length === 0}
                      onClick={() => {
                        setSplitSelectedIds([]);
                        setSplitModal(true);
                      }}
                      className="bm-btn-secondary text-xs !py-1.5"
                    >
                      <GitFork className="h-3.5 w-3.5" />
                      Tách sổ hộ khẩu
                    </button>
                    <button
                      type="button"
                      onClick={() => setCloseBookModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Đóng sổ
                    </button>
                  </div>
                )}

                {/* Members table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr>
                        <th className="bm-th">Họ và tên</th>
                        <th className="bm-th">Quan hệ với chủ hộ</th>
                        <th className="bm-th">Từ ngày</th>
                        <th className="bm-th">Đến ngày</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookDetail.members.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="bm-td text-center py-6 text-slate-400">
                            Không có thành viên hiệu lực vào ngày {formatDate(bookDetail.asOf)}.
                          </td>
                        </tr>
                      ) : (
                        bookDetail.members.map((m) => (
                          <tr key={m.membershipId}>
                            <td className="bm-td font-medium text-slate-900">{m.fullName}</td>
                            <td className="bm-td">{RELATIONSHIP_LABELS[m.relationship]}</td>
                            <td className="bm-td tabular-nums">{formatDate(m.fromDate)}</td>
                            <td className="bm-td tabular-nums">
                              {m.toDate ? formatDate(m.toDate) : 'Hiện tại'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Lịch sử người đại diện (A15–A16) */}
      {activeTab === 'representatives' && (
        <div className="bm-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Timeline Người đại diện chịu trách nhiệm thanh toán
              </h2>
              <p className="text-xs text-slate-500">Theo dõi đầy đủ lịch sử thay đổi đại diện theo ngày hiệu lực</p>
            </div>
            {selectedBookId && !bookDetail?.closedOn && (
              <button type="button" onClick={openChangeRep} className="bm-btn-primary text-xs">
                <UserCheck className="h-4 w-4" />
                Đổi người đại diện
              </button>
            )}
          </div>

          <div className="space-y-3">
            {!repsPage?.items.length ? (
              <p className="text-xs text-slate-400 py-6 text-center">Chưa có lịch sử người đại diện.</p>
            ) : (
              repsPage.items.map((rep) => (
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
      )}

      {/* MODAL: Mở sổ mới (A13) */}
      <Modal
        open={openBookModal}
        onClose={() => setOpenBookModal(false)}
        title="Mở sổ hộ khẩu mới"
        subtitle="Ghi nhận số sổ mới cùng thông tin người đại diện đầu tiên của căn hộ."
        footer={
          <>
            <button type="button" onClick={() => setOpenBookModal(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={openBookMutation.isPending || !newBookNo || !repName || repCccd.length !== 12}
              onClick={() => openBookMutation.mutate()}
              className="bm-btn-primary"
            >
              Mở sổ hộ khẩu
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="bm-label">Số sổ hộ khẩu *</label>
              <input value={newBookNo} onChange={(e) => setNewBookNo(e.target.value)} className="bm-input" placeholder="SHK-2026-1503" />
            </div>
            <div>
              <label className="bm-label">Ngày cấp *</label>
              <input type="date" value={newIssuedOn} onChange={(e) => setNewIssuedOn(e.target.value)} className="bm-input" />
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2.5">Người đại diện đầu tiên</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="bm-label">Họ và tên *</label>
                <input value={repName} onChange={(e) => setRepName(e.target.value)} className="bm-input" />
              </div>
              <div>
                <label className="bm-label">Số CCCD (12 chữ số) *</label>
                <input value={repCccd} onChange={(e) => setRepCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" placeholder="001090123456" />
              </div>
              <div>
                <label className="bm-label">Số điện thoại *</label>
                <input value={repPhone} onChange={(e) => setRepPhone(e.target.value)} className="bm-input" />
              </div>
              <div>
                <label className="bm-label">Ghi chú</label>
                <input value={repNote} onChange={(e) => setRepNote(e.target.value)} className="bm-input" />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* MODAL: Đóng sổ (A14) */}
      <Modal
        open={closeBookModal}
        onClose={() => setCloseBookModal(false)}
        title={`Đóng sổ hộ khẩu ${bookDetail?.bookNo ?? ''}`}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setCloseBookModal(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={closeBookMutation.isPending}
              onClick={() => closeBookMutation.mutate()}
              className="bm-btn-danger"
            >
              Xác nhận đóng sổ
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Nhập ngày đóng sổ (<code>closedOn</code>). Hãy đảm bảo đã xử lý các thành viên còn hiệu lực.
          </p>
          <div>
            <label className="bm-label">Ngày đóng sổ *</label>
            <input type="date" value={closedOn} onChange={(e) => setClosedOn(e.target.value)} className="bm-input" />
          </div>
        </div>
      </Modal>

      {/* MODAL: Đổi người đại diện (A16) */}
      <Modal
        open={changeRepModal}
        onClose={() => setChangeRepModal(false)}
        title="Đổi người đại diện"
        subtitle="Hiệu lực [effectiveDate, endDate). V1.0 chỉ nhận ngày hiện tại hoặc quá khứ hợp lệ và lớn hơn ngày bắt đầu đại diện cũ."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setChangeRepModal(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={changeRepMutation.isPending || !chName || chCccd.length !== 12}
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
            <div>
              <label className="bm-label">Ngày hiệu lực (≤ hôm nay) *</label>
              <input
                type="date"
                max={todayISO()}
                value={chDate}
                onChange={(e) => setChDate(e.target.value)}
                className="bm-input"
              />
            </div>
            <div>
              <label className="bm-label">Họ tên đại diện mới *</label>
              <input value={chName} onChange={(e) => setChName(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Số CCCD (12 chữ số) *</label>
              <input value={chCccd} onChange={(e) => setChCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" />
            </div>
            <div>
              <label className="bm-label">Số điện thoại *</label>
              <input value={chPhone} onChange={(e) => setChPhone(e.target.value)} className="bm-input" />
            </div>
          </div>
          <div>
            <label className="bm-label">Ghi chú</label>
            <input value={chNote} onChange={(e) => setChNote(e.target.value)} className="bm-input" />
          </div>

          {bookDetail && bookDetail.members.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2">
                Cập nhật quan hệ các thành viên
              </h4>
              <div className="space-y-2">
                {bookDetail.members.map((m) => (
                  <div key={m.residentId} className="flex items-center justify-between gap-3 bg-slate-50 rounded-lg px-3 py-2">
                    <span className="text-sm font-medium text-slate-800">{m.fullName}</span>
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

      {/* MODAL: Tách sổ hộ khẩu (A17) */}
      <Modal
        open={splitModal}
        onClose={() => setSplitModal(false)}
        title="Tách sổ hộ khẩu sang căn đích"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setSplitModal(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={
                splitMutation.isPending ||
                !splitTargetAptId ||
                !splitBookNo ||
                splitSelectedIds.length === 0 ||
                !splitRepName ||
                (needsReplacementRep && (!replRepName || replRepCccd.length !== 12))
              }
              onClick={() => splitMutation.mutate()}
              className="bm-btn-primary"
            >
              Thực hiện tách sổ
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="bm-label">Căn hộ đích *</label>
              <select
                value={splitTargetAptId}
                onChange={(e) => setSplitTargetAptId(Number(e.target.value))}
                className="bm-select"
              >
                <option value={0}>-- Chọn căn đích --</option>
                {(allApts?.items ?? [])
                  .filter((a) => a.id !== apartmentId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} (Tầng {a.floor} · {a.apartmentType})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="bm-label">Số sổ mới *</label>
              <input value={splitBookNo} onChange={(e) => setSplitBookNo(e.target.value)} className="bm-input" placeholder="SHK-2026-NEW" />
            </div>
            <div>
              <label className="bm-label">Ngày hiệu lực *</label>
              <input type="date" value={splitDate} onChange={(e) => setSplitDate(e.target.value)} className="bm-input" />
            </div>
          </div>

          <div>
            <label className="bm-label">Chọn thành viên chuyển sang sổ mới *</label>
            <div className="space-y-2 border border-slate-200 rounded-xl p-3">
              {(bookDetail?.members ?? []).map((m) => {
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
                      <span className="font-medium text-slate-800">{m.fullName}</span>
                      {m.fullName === currentRepName && (
                        <Badge label="Đại diện hiện tại" tone="amber" />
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
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2">Người đại diện của sổ mới</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={splitRepName} onChange={(e) => setSplitRepName(e.target.value)} className="bm-input" placeholder="Họ tên *" />
              <input value={splitRepCccd} onChange={(e) => setSplitRepCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" placeholder="CCCD 12 số *" />
              <input value={splitRepPhone} onChange={(e) => setSplitRepPhone(e.target.value)} className="bm-input" placeholder="Số điện thoại *" />
            </div>
          </div>

          {/* Tự động hiện replacementRepresentative khi đại diện cũ chuyển đi và sổ nguồn còn người */}
          {needsReplacementRep && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2.5">
              <h4 className="text-xs font-bold text-amber-900 uppercase">
                Người đại diện thay thế cho sổ nguồn *
              </h4>
              <p className="text-xs text-amber-800">
                Người đại diện hiện tại ({currentRepName}) nằm trong nhóm chuyển đi và sổ nguồn vẫn còn {remainingCount} thành viên.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input value={replRepName} onChange={(e) => setReplRepName(e.target.value)} className="bm-input" placeholder="Họ tên thay thế *" />
                <input value={replRepCccd} onChange={(e) => setReplRepCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" placeholder="CCCD 12 số *" />
                <input value={replRepPhone} onChange={(e) => setReplRepPhone(e.target.value)} className="bm-input" placeholder="Số điện thoại *" />
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* MODAL: Thêm nhân khẩu vào sổ (A20) */}
      <Modal
        open={addMemberModal}
        onClose={() => setAddMemberModal(false)}
        title="Thêm nhân khẩu vào sổ hộ khẩu"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setAddMemberModal(false)} className="bm-btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              disabled={
                addMemberMutation.isPending ||
                (memberMode === 'existing' ? !existingResId : !newResName || newResCccd.length !== 12)
              }
              onClick={() => addMemberMutation.mutate()}
              className="bm-btn-primary"
            >
              Thêm nhân khẩu
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMemberMode('new')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                memberMode === 'new' ? 'bg-white text-indigo-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              Tạo hồ sơ cư dân mới
            </button>
            <button
              type="button"
              onClick={() => setMemberMode('existing')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                memberMode === 'existing' ? 'bg-white text-indigo-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              Chọn cư dân đã có hồ sơ
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="bm-label">Ngày nhập sổ *</label>
              <input type="date" value={addFromDate} onChange={(e) => setAddFromDate(e.target.value)} className="bm-input" />
            </div>
            <div>
              <label className="bm-label">Quan hệ với chủ hộ *</label>
              <select value={addRel} onChange={(e) => setAddRel(e.target.value as Relationship)} className="bm-select">
                {Object.entries(RELATIONSHIP_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="bm-label">Trạng thái cư trú *</label>
              <select value={addStatus} onChange={(e) => setAddStatus(e.target.value as EntryStatus)} className="bm-select">
                <option value="PERMANENT">Thường trú</option>
                <option value="TEMPORARY">Tạm trú</option>
              </select>
            </div>
          </div>

          {memberMode === 'existing' ? (
            <div>
              <label className="bm-label">Chọn cư dân *</label>
              <select
                value={existingResId}
                onChange={(e) => setExistingResId(Number(e.target.value))}
                className="bm-select"
              >
                <option value={0}>-- Chọn cư dân trong hệ thống --</option>
                {(allResidents?.items ?? []).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} — CCCD: {r.cccd}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="bm-label">Họ và tên *</label>
                <input value={newResName} onChange={(e) => setNewResName(e.target.value)} className="bm-input" />
              </div>
              <div>
                <label className="bm-label">CCCD (12 chữ số) *</label>
                <input value={newResCccd} onChange={(e) => setNewResCccd(normalizeCCCD(e.target.value))} className="bm-input font-mono" placeholder="001200123456" />
              </div>
              <div>
                <label className="bm-label">Ngày sinh *</label>
                <input type="date" value={newResDob} onChange={(e) => setNewResDob(e.target.value)} className="bm-input" />
              </div>
              <div>
                <label className="bm-label">Giới tính *</label>
                <select value={newResGender} onChange={(e) => setNewResGender(e.target.value as Gender)} className="bm-select">
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
              <div>
                <label className="bm-label">Số điện thoại</label>
                <input value={newResPhone} onChange={(e) => setNewResPhone(e.target.value)} className="bm-input" />
              </div>
              <div>
                <label className="bm-label">Nghề nghiệp</label>
                <input value={newResOcc} onChange={(e) => setNewResOcc(e.target.value)} className="bm-input" />
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
