/** Kiểu dùng chung: định dạng ngày giờ, phân trang và lỗi. Tên và chữ hoa, chữ thường phải khớp backend. */

// Kiểu nguyên thủy quy ước
export type Id = number;
/** Dạng YYYY-MM-DD, ví dụ: "2026-12-08" */
export type ISODate = string;
/** Dạng YYYY-MM, ví dụ: "2026-12" */
export type YearMonth = string;
/** Dạng YYYY-MM-DDTHH:mm:ss+07:00, ví dụ: "2026-12-08T10:30:00+07:00" */
export type ISODateTime = string;
export type PdfFormat = 'pdf';

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
}

export interface ApiError {
  code: string;
  message: string;
}
