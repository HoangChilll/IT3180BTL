# BlueMoon · Giao diện

React 18, TypeScript, Vite, Tailwind CSS và TanStack Query. Cách chạy, cấu hình và cấu trúc thư mục: [README chính](../README.md). Trang nào nằm ở file nào: [Bản đồ code](../docs/ban-do-code.md#giao-diện).

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # kiểm tra kiểu và build
```

- `.env.example` (sao chép thành `.env`) chọn địa chỉ API và nguồn dữ liệu mặc định. Không có `.env` thì dùng dữ liệu mẫu.
- Nút trên thanh trên cùng chuyển giữa **Dữ liệu mẫu** và **Máy chủ**; chuyển xong cần đăng nhập lại.
- Quyền xem trang khai báo ở `src/lib/permissions.ts`, phải khớp `SecurityConfig.java` của backend.
