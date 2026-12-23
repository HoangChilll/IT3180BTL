import React from 'react';
import { Calendar, GitFork, Plus, UserCheck, UserPlus, XCircle } from 'lucide-react';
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
          <h2 className="text-sm font-semibold text-slate-900">Danh sách sổ hộ khẩu</h2>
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
            <Plus className="h-3.5 w-3.5" />
            Mở sổ mới
          </button>
        </div>
        <div className="space-y-2">
          {!books.length ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Căn hộ chưa có sổ hộ khẩu nào.
            </p>
          ) : (
            books.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBook(b.id)}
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
        {!book ? (
          <div className="text-center py-10 text-xs text-slate-400">
            Chọn một sổ hộ khẩu bên trái để xem chi tiết thành viên.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Sổ {book.bookNo}</h3>
                <p className="text-xs text-slate-500">
                  Người đại diện hiệu lực:{' '}
                  <span className="font-semibold text-slate-800">
                    {book.representative
                      ? `${book.representative.residentName} (${book.representative.cccd})`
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
                  className="bm-btn-primary text-xs !py-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Thêm nhân khẩu
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDialog('change-representative')}
                  className="bm-btn-secondary text-xs !py-1.5"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Đổi người đại diện
                </button>
                <button
                  type="button"
                  disabled={book.members.length === 0}
                  onClick={() => onOpenDialog('split')}
                  className="bm-btn-secondary text-xs !py-1.5"
                >
                  <GitFork className="h-3.5 w-3.5" />
                  Tách sổ hộ khẩu
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDialog('close')}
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
                  {book.members.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="bm-td text-center py-6 text-slate-400">
                        Không có thành viên hiệu lực vào ngày {formatDate(book.asOf)}.
                      </td>
                    </tr>
                  ) : (
                    book.members.map((m) => (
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
  );
};
