import React from 'react';
import type { BookDetail, BookRow } from '@/features/residency/types';
import { RELATIONSHIP_LABELS } from '@/lib/labels';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import type { HouseholdDialog } from './types';

interface HouseholdBooksTabProps {
  books: BookRow[];
  book?: BookDetail;
  selectedBookId: number | null;
  asOf: string;
  onSelectBook: (bookId: number) => void;
  onChangeAsOf: (day: string) => void;
  onOpenDialog: (dialog: HouseholdDialog) => void;
}

/** Danh sách sổ hộ của căn và chi tiết sổ đang chọn (A11–A12). */
export const HouseholdBooksTab: React.FC<HouseholdBooksTabProps> = ({
  books,
  book,
  selectedBookId,
  asOf,
  onSelectBook,
  onChangeAsOf,
  onOpenDialog,
}) => {
  const hasOpenBook = books.some((b) => !b.closedOn);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Danh sách sổ của căn */}
      <div className="bm-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="bm-section-title">Danh sách sổ hộ khẩu</h2>
          <button
            type="button"
            disabled={hasOpenBook}
            title={
              hasOpenBook
                ? 'Mỗi căn hộ chỉ có tối đa 1 sổ đang mở (đóng sổ cũ trước khi mở sổ mới)'
                : undefined
            }
            onClick={() => onOpenDialog('open')}
            className="bm-btn-primary !px-2.5 !py-1.5 text-xs"
          >
            Mở sổ mới
          </button>
        </div>
        <div className="space-y-2">
          {!books.length ? (
            <p className="text-xs text-ink-500 py-6 text-center">
              Căn hộ chưa có sổ hộ khẩu nào.
            </p>
          ) : (
            books.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBook(b.id)}
                className={`w-full text-left rounded-md border p-3 transition ${
                  selectedBookId === b.id
                    ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600/20'
                    : 'border-ink-200 hover:bg-ink-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink-900 text-sm">{b.bookNo}</span>
                  <Badge
                    label={b.closedOn ? 'Đã đóng' : 'Đang mở'}
                    tone={b.closedOn ? 'off' : 'ok'}
                  />
                </div>
                <div className="text-xs text-ink-500 mt-1">
                  Cấp ngày {formatDate(b.issuedOn)}
                  {b.closedOn && `, đóng ngày ${formatDate(b.closedOn)}`}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chi tiết sổ đang chọn */}
      <div className="bm-card p-5 lg:col-span-2 space-y-4">
        {!book ? (
          <div className="text-center py-10 text-xs text-ink-500">
            Chọn một sổ hộ khẩu bên trái để xem chi tiết thành viên.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ink-100">
              <div>
                <h3 className="text-base font-semibold text-ink-900">Sổ {book.bookNo}</h3>
                <p className="text-xs text-ink-500">
                  Người đại diện hiệu lực:{' '}
                  <span className="font-semibold text-ink-800">
                    {book.representative
                      ? `${book.representative.residentName} (${book.representative.cccd})`
                      : 'Chưa có'}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-ink-500">Ngày chốt:</span>
                  <input
                    type="date"
                    value={asOf}
                    onChange={(e) => onChangeAsOf(e.target.value)}
                    className="bm-input !w-auto !py-1 !px-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Action buttons on open book */}
            {!book.closedOn && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDialog('add-member')}
                  className="bm-btn-secondary"
                >
                  Thêm nhân khẩu
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDialog('change-representative')}
                  className="bm-btn-secondary"
                >
                  Đổi người đại diện
                </button>
                <button
                  type="button"
                  disabled={book.members.length === 0}
                  onClick={() => onOpenDialog('split')}
                  className="bm-btn-secondary"
                >
                  Tách sổ hộ khẩu
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDialog('close')}
                  className="bm-row-action-danger"
                >
                  Đóng sổ
                </button>
              </div>
            )}

            {/* Members table */}
            <div className="overflow-x-auto border border-ink-200 rounded-md">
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
                  {book.members.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="bm-td text-center py-6 text-ink-500">
                        Không có thành viên hiệu lực vào ngày {formatDate(book.asOf)}.
                      </td>
                    </tr>
                  ) : (
                    book.members.map((m) => (
                      <tr key={m.membershipId}>
                        <td className="bm-td font-medium text-ink-900">{m.fullName}</td>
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
  );
};
