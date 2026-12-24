import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import type { ApiError } from '@/lib/types';
import { toast } from '@/lib/toast';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

// Cho phép bật/tắt Mock Mode động từ Topbar hoặc .env
const STORAGE_KEY = 'bluemoon_use_mock';

export function isMockEnabled(): boolean {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) return saved === 'true';
  return (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';
}

export function setMockEnabled(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEY, String(enabled));
}

export class AppApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AppApiError';
    this.status = status;
    this.code = code;
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

type SessionExpiredListener = () => void;
let sessionExpiredListener: SessionExpiredListener | null = null;

/** Gọi khi backend trả UNAUTHENTICATED: hết phiên, tài khoản bị khóa hoặc mật khẩu vừa được đổi ở nơi khác. */
export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListener = listener;
  return () => {
    if (sessionExpiredListener === listener) sessionExpiredListener = null;
  };
}

function isSessionExpired(status: number, code: string): boolean {
  return status === 401 && code === 'UNAUTHENTICATED';
}

// Interceptor xử lý lỗi tập trung đọc { code, message } từ backend
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const status = error.response?.status ?? 0;
    let code = 'NETWORK_ERROR';
    let message = 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.';

    if (error.response?.data) {
      // Nếu request là blob (PDF/Excel) nhưng server trả JSON lỗi
      if (error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text) as Partial<ApiError>;
          code = parsed.code || `HTTP_${status}`;
          message = parsed.message || `Lỗi máy chủ (${status})`;
        } catch {
          code = `HTTP_${status}`;
          message = `Không thể tải tệp tin (mã lỗi ${status}).`;
        }
      } else {
        code = error.response.data.code || `HTTP_${status}`;
        message = error.response.data.message || `Yêu cầu thất bại (mã lỗi ${status}).`;
      }
    }

    // Cho phép một số màn hình (như C02 xử lý riêng 409) tắt toast mặc định nếu cần
    const suppressToast = (error.config as AxiosRequestConfig & { suppressErrorToast?: boolean })
      ?.suppressErrorToast;

    // Máy chủ chưa sẵn sàng (đang khởi động, mất kết nối): báo một câu dễ hiểu thay vì mã HTTP
    if (status === 0 || status === 502 || status === 503 || status === 504) {
      code = status === 0 ? 'NETWORK_ERROR' : 'SERVER_UNAVAILABLE';
      message = 'Không kết nối được máy chủ. Vui lòng thử lại sau ít phút.';
    }

    if (isSessionExpired(status, code)) {
      sessionExpiredListener?.();
    } else if (!suppressToast) {
      toast.error(code === 'NETWORK_ERROR' || code === 'SERVER_UNAVAILABLE' ? 'Mất kết nối máy chủ' : 'Không thực hiện được', message);
    }

    return Promise.reject(new AppApiError(status, code, message));
  },
);

/**
 * Tải file nhị phân (PDF / XLSX) bằng fetch/axios response.blob()
 */
export async function fetchBinaryBlob(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<Blob> {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), { method: 'GET', credentials: 'include' });
  } catch {
    const message = 'Không kết nối được máy chủ. Vui lòng thử lại sau ít phút.';
    toast.error('Không tải được tệp', message);
    throw new AppApiError(0, 'NETWORK_ERROR', message);
  }

  if (!response.ok) {
    let code = `HTTP_${response.status}`;
    let message = `Không thể tải tệp (mã ${response.status})`;
    try {
      const errJson = (await response.json()) as Partial<ApiError>;
      if (errJson.code) code = errJson.code;
      if (errJson.message) message = errJson.message;
    } catch {
      // bỏ qua nếu không phải JSON
    }
    if (isSessionExpired(response.status, code)) sessionExpiredListener?.();
    else toast.error('Không tải được tệp', message);
    throw new AppApiError(response.status, code, message);
  }

  return response.blob();
}
