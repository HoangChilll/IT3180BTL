import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onSizeChange?: (nextSize: number) => void;
}

const STEP_BUTTON =
  'rounded border border-ink-300 bg-white p-1 text-ink-700 enabled:hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-40';

export const Pagination: React.FC<PaginationProps> = ({
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
}) => {
  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 px-4 py-2.5 text-[13px] tabular-nums text-ink-500">
      <div>
        {from}–{to} trong {totalElements}
      </div>
      <div className="flex items-center gap-4">
        {onSizeChange && (
          <label className="flex items-center gap-2">
            Số dòng
            <select
              value={size}
              onChange={(e) => onSizeChange(Number(e.target.value))}
              className="rounded border border-ink-300 bg-white px-1.5 py-1 text-[13px] text-ink-800"
            >
              {[10, 20, 50, 100].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-center gap-2">
          <button type="button" disabled={page <= 0} onClick={() => onPageChange(page - 1)} className={STEP_BUTTON} aria-label="Trang trước">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span>
            Trang {page + 1}/{Math.max(1, totalPages)}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className={STEP_BUTTON}
            aria-label="Trang sau"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
