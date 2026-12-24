import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useRole } from '@/features/staff/RoleContext';
import { canCollect, canManageResidency } from '@/lib/permissions';
import { residencyApi } from '@/features/residency/api';
import { APARTMENT_STATUS_LABELS, APARTMENT_TYPE_LABELS } from '@/lib/labels';
import { formatArea, todayISO } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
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

/** Mỗi căn một bản riêng: chuyển từ căn này sang căn khác không mang theo sổ và hộp thoại đang mở. */
export const ApartmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return <ApartmentDetailView key={id} apartmentId={Number(id)} />;
};

const ApartmentDetailView: React.FC<{ apartmentId: number }> = ({ apartmentId }) => {
  const { role } = useRole();
  // Kế toán và thủ quỹ chỉ xem hồ sơ căn; sổ hộ và dữ liệu cá nhân cư dân thuộc cán bộ dân cư
  const mayManage = canManageResidency(role);

  const [activeTab, setActiveTab] = useState<DetailTab>('general');
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [bookAsOf, setBookAsOf] = useState(todayISO());
  const [dialog, setDialog] = useState<HouseholdDialog | null>(null);

  // A08 · Chi tiết căn hộ
  const { data: apartment, isLoading, refetch } = useQuery({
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

  if (!apartment) {
    return isLoading ? (
      <p className="text-ink-500">Đang tải hồ sơ căn hộ</p>
    ) : (
      <div>
        <h1 className="bm-page-title">Không mở được hồ sơ căn hộ</h1>
        <p className="mt-2 text-ink-600">Căn hộ không tồn tại hoặc máy chủ chưa phản hồi.</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => refetch()} className="bm-btn-primary">Tải lại</button>
          <Link to="/residency/apartments" className="bm-btn-secondary">Về danh sách căn hộ</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link to="/residency/apartments" className="bm-link text-[13px]">Căn hộ</Link>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="bm-page-title">Căn hộ {apartment.code}</h1>
              <Badge meta={APARTMENT_STATUS_LABELS[apartment.status]} />
            </div>
            <p className="mt-1 text-ink-600">
              Tầng {apartment.floor}, {APARTMENT_TYPE_LABELS[apartment.apartmentType].toLowerCase()}, {formatArea(apartment.area)}. Đại
              diện: {apartment.representativeName ?? 'chưa có'}
            </p>
          </div>
          {canCollect(role) && (
            <Link to={`/collections/counter?code=${encodeURIComponent(apartment.code)}`} className="bm-btn-primary">
              Thu tiền căn này
            </Link>
          )}
        </div>
      </div>

      {mayManage && (
        <Tabs
          tabs={[
            { key: 'general', label: 'Thông tin chung' },
            { key: 'books', label: 'Sổ hộ khẩu và thành viên' },
            { key: 'representatives', label: 'Người đại diện' },
          ]}
          active={activeTab}
          onChange={setActiveTab}
        />
      )}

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
