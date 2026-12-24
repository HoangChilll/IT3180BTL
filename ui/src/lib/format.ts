import type { ISODate, ISODateTime, YearMonth } from '@/lib/types';

/**
 * Định dạng tiền tệ VNĐ: 1250000 -> "1.250.000 đ"
 */
export function formatVND(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '0 đ';
  const formatted = new Intl.NumberFormat('vi-VN').format(Math.round(amount));
  return `${formatted} đ`;
}

/**
 * Định dạng diện tích: 78.5 -> "78,5 m²"
 */
export function formatArea(area: number | null | undefined): string {
  if (area === null || area === undefined) return '—';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(area)} m²`;
}

/**
 * Định dạng ngày hiển thị DD/MM/YYYY từ ISODate (YYYY-MM-DD) hoặc ISODateTime
 */
export function formatDate(value: ISODate | ISODateTime | null | undefined): string {
  if (!value) return '—';
  const datePart = value.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return value;
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
}

/**
 * Định dạng ngày giờ hiển thị DD/MM/YYYY HH:mm từ ISODateTime (+07:00)
 */
export function formatDateTime(value: ISODateTime | null | undefined): string {
  if (!value) return '—';
  const dateStr = formatDate(value);
  const timeMatch = value.match(/T(\d{2}:\d{2})/);
  return timeMatch ? `${dateStr} ${timeMatch[1]}` : dateStr;
}

/**
 * Định dạng kỳ YearMonth: "2026-12" -> "12/2026", "2026-Q4" -> "Quý 4/2026"
 */
export function formatPeriod(period: YearMonth | null | undefined): string {
  if (!period) return '—';
  const [y, m] = period.split('-');
  if (!y || !m) return period;
  if (m.startsWith('Q')) return `Quý ${m.slice(1)}/${y}`;
  return `${m}/${y}`;
}

/**
 * Lấy ngày hiện tại chuẩn ISODate (YYYY-MM-DD) theo giờ Việt Nam (+07:00)
 */
export function todayISO(): ISODate {
  const now = new Date();
  const vnTime = new Date(now.getTime() + (7 * 60 + now.getTimezoneOffset()) * 60000);
  const y = vnTime.getFullYear();
  const m = String(vnTime.getMonth() + 1).padStart(2, '0');
  const d = String(vnTime.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Lấy thời điểm hiện tại chuẩn ISODateTime (+07:00)
 */
export function nowISODateTime(): ISODateTime {
  const now = new Date();
  const vnTime = new Date(now.getTime() + (7 * 60 + now.getTimezoneOffset()) * 60000);
  const y = vnTime.getFullYear();
  const m = String(vnTime.getMonth() + 1).padStart(2, '0');
  const d = String(vnTime.getDate()).padStart(2, '0');
  const hh = String(vnTime.getHours()).padStart(2, '0');
  const mm = String(vnTime.getMinutes()).padStart(2, '0');
  const ss = String(vnTime.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`;
}

/**
 * Lấy tháng hiện tại chuẩn YearMonth (YYYY-MM)
 */
export function currentYearMonth(): YearMonth {
  return todayISO().slice(0, 7);
}

/**
 * Chuẩn hóa chuỗi CCCD 12 chữ số (luôn giữ số 0 ở đầu)
 */
export function normalizeCCCD(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12);
}

/**
 * Sinh UUID v4 chuẩn cho Idempotency-Key (C02)
 */
export function generateUUIDv4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Tải file từ Blob xuống máy người dùng
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  // Dữ liệu mẫu xuất CSV; giữ đuôi .xlsx thì Excel từ chối mở
  if (blob.type.startsWith('text/csv')) filename = filename.replace(/\.xlsx$/, '.csv');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Kỳ trước `period` (YYYY-MM) một số tháng. */
export function monthsBefore(period: string, months: number): string {
  const [year, month] = period.split('-').map(Number);
  const index = year * 12 + (month - 1) - months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}
