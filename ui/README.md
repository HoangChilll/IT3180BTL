# BlueMoon: giao diện

React 18, TypeScript, Vite, Tailwind CSS và TanStack Query. Cách chạy, cấu hình và cấu trúc thư mục: [README chính](../README.md). Trang nào nằm ở file nào: [Bản đồ code](../docs/ban-do-code.md#giao-diện).

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # kiểm tra kiểu và build
npm run check:vercel   # kiểm tra vercel.ts, cần Node.js 22 trở lên
```

- `.env.example` (sao chép thành `.env`) chọn địa chỉ API và nguồn dữ liệu mặc định. Không có `.env` thì dùng dữ liệu mẫu.
- Nút trên thanh trên cùng chuyển giữa **Dữ liệu mẫu** và **Dữ liệu máy chủ**; chuyển xong cần đăng nhập lại.
- Quyền xem trang khai báo ở `src/lib/permissions.ts`, phải khớp `SecurityConfig.java` của backend.

## Quy ước giao diện

- **Màu** khai báo trong `tailwind.config.js`: `ink` (chữ, viền, nền), `brand` (xanh đêm, nút và liên kết), `lamp` (vàng cửa sổ, chỉ dùng cho phần đã nộp), `ok`, `warn`, `bad` (trạng thái). Không dùng màu mặc định của Tailwind.
- **Chữ:** Archivo, cài qua npm nên không tải từ máy chủ ngoài. Cột số dùng `tabular-nums`.
- **Lớp dùng chung** (`bm-btn-primary`, `bm-input`, `bm-card`, `bm-th`, `bm-td`...) nằm trong `src/index.css`.
- **Thành phần dùng chung** trong `src/components/ui/`:

  | File | Dùng để |
  | --- | --- |
  | `Field` | Nhãn gắn với ô nhập, kèm gợi ý và lỗi |
  | `TableStatus` | Hàng báo đang tải, lỗi (có nút tải lại) hoặc bảng trống |
  | `Tabs` | Tab của trang và nhóm nút chọn một |
  | `Badge` | Trạng thái, nhãn lấy từ `src/lib/labels.ts` |
  | `Modal` | Hộp thoại, tự giữ tiêu điểm và đóng bằng Esc |
  | `Figures` | Dãy số tổng |

- **Câu chữ:** viết hoa đầu câu, nút ghi đúng việc sẽ làm ("Thu tiền và lập phiếu"), không để lộ mã kỹ thuật.
