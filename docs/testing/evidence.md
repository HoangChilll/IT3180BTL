# Bằng chứng kiểm thử giao diện BlueMoon

[Log Edge](evidence/run.txt) ghi giá trị quan sát của 14 ca Mock trong [báo cáo ngày 24/12/2026](test-execution-report.md). Dùng mã UI để tìm từng kết quả. Ảnh chụp sử dụng tài khoản và dữ liệu mẫu của ứng dụng.

| Ca | Bằng chứng | Nội dung đối chiếu |
| --- | --- | --- |
| UI-01–04 | [Form trống](evidence/01.png) · [Mật khẩu đã che](evidence/04.png) | Chuyển hướng, hai trường bắt buộc và kiểu mật khẩu. Kiểm tra `missingAndFocused` trong log cho UI-02, UI-03 |
| UI-05–06 | [Trước khi bấm nhãn](evidence/05.png) · [Sau khi bấm](evidence/06.png) | Khung 390 × 844. Xem `activeTag` trong log để xác minh [BUG-01](bug-report.md) |
| UI-07 | [Bảng điều khiển](evidence/07.png) | Trang đầu của ADMIN |
| UI-16–18 | [Log](evidence/run.txt) | Số dòng tài khoản, URL sau đăng xuất và thông báo khi nhập sai |
| UI-19 | [Trang bị chặn](evidence/19.png) | Thủ quỹ mở trang cán bộ. Log liệt kê cả hai URL bị chặn |
| UI-20 | [Tra phiếu thu](evidence/20.png) | Mã phiếu, căn hộ và tổng tiền |
| UI-21 | [Log](evidence/run.txt) | Mã căn, tầng và diện tích trên trang chi tiết |
| UI-22 | [Danh sách hóa đơn](evidence/22.png) | Dòng phí quản lý căn A-1201, kỳ 12/2026 |

## Chạy lại Mock

Cần Node.js 24, npm và Microsoft Edge. Mở hai cửa sổ PowerShell ở gốc repo trên nhánh chứa tài liệu. Trong cửa sổ thứ nhất, cài phụ thuộc theo lockfile, build và giữ máy chủ xem trước chạy trên cổng 4273.

```powershell
$env:VITE_USE_MOCK='true'
npm.cmd ci --prefix ui
npm.cmd --prefix ui run build
npm.cmd --prefix ui run preview -- --host 127.0.0.1 --port 4273 --strictPort
```

Trong cửa sổ thứ hai, cài Playwright Core vào thư mục tạm để giữ nguyên phụ thuộc của ứng dụng rồi chạy [script](smoke.cjs).

```powershell
$qa = Join-Path $env:TEMP 'bluemoon-qa'
npm.cmd install --prefix "$qa" --no-save playwright-core@1.67.0-alpha-2026-12-17
$env:NODE_PATH = Join-Path $qa 'node_modules'
node docs/testing/smoke.cjs
$LASTEXITCODE
```

Script in đường dẫn thư mục tạm mới ở dòng đầu và lưu `run.txt` cùng ảnh PNG tại đó. Mã thoát 0 khi mọi ca đạt, 1 khi có ca lỗi hoặc script bị gián đoạn. Kiểm tra đủ 14 dòng kết quả trước khi tổng hợp. Mỗi lần chạy chỉ tính các ca có kết quả. Dừng máy chủ bằng Ctrl+C.

## Lưu kết quả mới

- Ghi ngày, commit ứng dụng, môi trường và mã ca. Xem lại log và ảnh cùng đợt trước khi cập nhật thư mục `evidence/` và báo cáo.
- Với UI-08–15, dùng môi trường Live API theo [kế hoạch](test-plan.md). Lưu ảnh phân quyền, hồ sơ thử, số dư trước và sau thu, mã phiếu và báo cáo cùng kỳ. Che thông tin cá nhân, cookie và mật khẩu trước khi đưa vào Git.
