import React from 'react';

interface TableStatusProps {
  colSpan: number;
  loading: boolean;
  error: boolean;
  empty: string;
  onRetry: () => void;
}

/** Hàng thay cho dữ liệu khi bảng đang tải, tải lỗi hoặc không có gì. Lỗi không được hiện thành "không có dữ liệu". */
export const TableStatus: React.FC<TableStatusProps> = ({ colSpan, loading, error, empty, onRetry }) => {
  if (loading) {
    return (
      <>
        {[0, 1, 2, 3].map((row) => (
          <tr key={row} aria-hidden={row > 0}>
            <td colSpan={colSpan} className="border-b border-ink-100 px-4 py-3">
              {row === 0 && <span className="sr-only">Đang tải dữ liệu</span>}
              <div className="h-4 animate-pulse rounded bg-ink-100" style={{ width: `${88 - row * 13}%` }} />
            </td>
          </tr>
        ))}
      </>
    );
  }
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-ink-500">
        {error ? (
          <>
            Không tải được dữ liệu.{' '}
            <button type="button" onClick={onRetry} className="bm-link">
              Tải lại
            </button>
          </>
        ) : (
          empty
        )}
      </td>
    </tr>
  );
};
