import { isMockEnabled } from '@/lib/axios';

/**
 * Gộp hai bản của cùng một nhóm API. Mỗi lần gọi, chế độ dữ liệu mẫu quyết định dùng `mock` hay `live`,
 * nên bật/tắt trên thanh công cụ có hiệu lực ngay mà không cần tải lại trang.
 */
export function withMock<T extends object>(live: T, mock: T): T {
  return new Proxy(live, {
    get: (_target, name) => Reflect.get(isMockEnabled() ? mock : live, name),
  });
}
