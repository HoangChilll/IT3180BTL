import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, History, Info } from 'lucide-react';
import { useRole } from '@/features/staff/RoleContext';
import { canCollect, canManageResidency } from '@/lib/permissions';
import { residencyApi } from '@/features/residency/api';
import { APARTMENT_STATUS_LABELS } from '@/lib/labels';
import { formatArea, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { AddMemberModal } from './apartment-detail/AddMemberModal';
import { ApartmentInfoTab } from './apartment-detail/ApartmentInfoTab';
import { ChangeRepresentativeModal } from './apartment-detail/ChangeRepresentativeModal';
import { CloseBookModal } from './apartment-detail/CloseBookModal';
import { HouseholdBooksTab } from './apartment-detail/HouseholdBooksTab';
import { OpenBookModal } from './apartment-detail/OpenBookModal';
import { RepresentativesTab } from './apartment-detail/RepresentativesTab';
import { SplitBookModal } from './apartment-detail/SplitBookModal';
import type { HouseholdDialog } from './apartment-detail/types';

type DetailTab = 'general' | 'books' | 'representatives';

export const ApartmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const apartmentId = Number(id);
  const { role } = useRole();
  // Kế toán và thủ quỹ chỉ xem hồ sơ căn; sổ hộ và dữ liệu cá nhân cư dân thuộc cán bộ dân cư
  const mayManage = canManageResidency(role);

  const [activeTab, setActiveTab] = useState<DetailTab>('general');
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [bookAsOf, setBookAsOf] = useState(todayISO());
  const [dialog, setDialog] = useState<HouseholdDialog | null>(null);

  // A08 · Chi tiết căn hộ
  const { data: apartment, isLoading } = useQuery({
    queryKey: ['apartment', apartmentId],
    queryFn: () => residencyApi.getApartmentDetail(apartmentId),
    enabled: !!apartmentId,
  });

  // A11 · Danh sách sổ hộ khẩu
  const { data: booksPage } = useQuery({
    queryKey: ['apartment', apartmentId, 'books'],
    queryFn: () => residencyApi.getHouseholdBooks(apartmentId, { page: 0, size: 50 }),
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
    queryFn: () => residencyApi.getHouseholdBookDetail(selectedBookId!, bookAsOf),
    enabled: !!selectedBookId,
  });

  // A15 · Lịch sử người đại diện
  const { data: repsPage } = useQuery({
    queryKey: ['apartment', apartmentId, 'representatives'],
    queryFn: () => residencyApi.getRepresentatives(apartmentId, { page: 0, size: 50 }),
    enabled: !!apartmentId && mayManage,
  });

  const closeDialog = () => setDialog(null);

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

      {activeTab === 'general' && <ApartmentInfoTab apartment={apartment} mayManage={mayManage} />}

      {activeTab === 'books' && (
        <HouseholdBooksTab
          books={booksPage?.items ?? []}
          book={bookDetail}
          selectedBookId={selectedBookId}
          asOf={bookAsOf}
          onSelectBook={setSelectedBookId}
          onChangeAsOf={setBookAsOf}
          onOpenDialog={setDialog}
        />
      )}

      {activeTab === 'representatives' && (
        <RepresentativesTab
          representatives={repsPage?.items ?? []}
          canChange={!!selectedBookId && !bookDetail?.closedOn}
          onChange={() => setDialog('change-representative')}
        />
      )}

      {dialog === 'open' && (
        <OpenBookModal
          apartmentId={apartmentId}
          onClose={closeDialog}
          onOpened={(bookId) => {
            setSelectedBookId(bookId);
            closeDialog();
          }}
        />
      )}
      {bookDetail && (
        <>
          {dialog === 'close' && <CloseBookModal book={bookDetail} onClose={closeDialog} />}
          {dialog === 'change-representative' && (
            <ChangeRepresentativeModal book={bookDetail} onClose={closeDialog} />
          )}
          {dialog === 'split' && <SplitBookModal book={bookDetail} onClose={closeDialog} />}
          {dialog === 'add-member' && <AddMemberModal book={bookDetail} onClose={closeDialog} />}
        </>
      )}
    </div>
  );
};
