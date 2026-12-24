import { AppApiError, isMockEnabled } from '@/lib/axios';
import { toast } from '@/lib/toast';

/**
 * Gộp hai bản của cùng một nhóm API. Mỗi lần gọi, chế độ dữ liệu mẫu quyết định dùng `mock` hay `live`,
 * nên bật/tắt trên thanh công cụ có hiệu lực ngay mà không cần tải lại trang.
 *
 * Bản live báo lỗi bằng thông báo trong `lib/axios`; bản mock báo ở đây để hai chế độ cư xử như nhau.
 * `handledByScreen` là các hàm mà màn hình tự hiện lỗi.
 */
export function withMock<T extends object>(live: T, mock: T, handledByScreen: (keyof T)[] = []): T {
  return new Proxy(live, {
    get: (_target, name) => {
      if (!isMockEnabled()) return Reflect.get(live, name);
      const value: unknown = Reflect.get(mock, name);
      if (typeof value !== 'function' || handledByScreen.includes(name as keyof T)) return value;
      return async (...args: unknown[]) => {
        try {
          return await value.apply(mock, args);
        } catch (error) {
          if (error instanceof AppApiError) toast.error('Không thực hiện được', error.message);
          throw error;
        }
      };
    },
  });
}

/** Chạy thao tác bấm nút có gọi API. Lỗi API đã được hiện bằng thông báo nên chỉ cần dừng lại. */
export async function runReported(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error) {
    if (!(error instanceof AppApiError)) throw error;
  }
}
