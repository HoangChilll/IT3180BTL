# BlueMoon · Giao diện Web Quản trị Chung cư (52 API `/api/v1`)

Ứng dụng quản trị chung cư **BlueMoon** xây dựng bằng **React 18 + TypeScript + Vite + Tailwind CSS + TanStack Query + React Hook Form + Zod + Axios + Recharts**, bám sát 100% đặc tả `BlueMoon-API-rut-gon.md`.

## Hướng dẫn chạy dự án

1. Cài đặt dependencies (yêu cầu Node.js >= 18):
   ```bash
   npm install
   ```
2. Khởi chạy môi trường phát triển:
   ```bash
   npm run dev
   ```
3. Mở trình duyệt tại `http://localhost:5173`.

## Chế độ Mock Data & Kết nối Backend Spring Boot

- File `.env` mặc định đặt `VITE_API_BASE_URL=/api/v1` và `VITE_USE_MOCK=true` để xem trước đầy đủ 52 API ngay cả khi backend chưa chạy.
- Trên **Topbar** có sẵn nút **Mock Data / Live API** để chuyển nhanh chế độ dữ liệu, và **Bộ chuyển đổi vai trò** (`ADMIN`, `ACCOUNTANT`, `RESIDENCY_OFFICER`) để kiểm thử ẩn/hiện menu phân quyền.
- Khi kết nối backend thật (Spring Boot chạy ở `http://localhost:8080`), Vite dev server đã cấu hình sẵn proxy `/api -> http://localhost:8080`.
