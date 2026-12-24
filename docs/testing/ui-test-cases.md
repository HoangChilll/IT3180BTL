# Test case giao diện BlueMoon

Chuẩn bị theo [kế hoạch](test-plan.md). Giữ nguyên mã ca khi ghi [kết quả](test-execution-report.md) hoặc đính kèm [bằng chứng](evidence.md).

## Mock · chạy theo thứ tự trong [smoke.cjs](smoke.cjs)

Bắt đầu ở 1366 × 768. Sau UI-06, trở về kích thước này. Khi đổi vai trò, đăng xuất và chọn tài khoản dùng thử tương ứng.

| Mã | Ưu tiên | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| UI-01 | P0 | Mở /reports khi chưa đăng nhập | Chuyển đến /login với hai ô nhập |
| UI-02 | P1 | Xóa cả hai giá trị mẫu, bấm Đăng nhập | Ô tên báo thiếu và nhận focus |
| UI-03 | P1 | Nhập qa_demo, để trống mật khẩu, gửi | Ô mật khẩu báo thiếu và nhận focus |
| UI-04 | P1 | Gõ dummy vào mật khẩu | Ô có kiểu password, ký tự được che |
| UI-05 | P1 | Đổi sang 390 × 844 | Trang không cuộn ngang, nút gửi nằm trong chiều cao màn hình |
| UI-06 | P1 | Từ ô mật khẩu, bấm nhãn Tên đăng nhập ở kích thước trên | Con trỏ chuyển sang ô tên |
| UI-07 | P0 | Tải lại /login ở chế độ Mock, gửi giá trị mặc định | Về / và thấy Bảng điều khiển |
| UI-16 | P0 | Sau UI-07, dùng ADMIN mở `/admin/staff` | Có đúng một dòng chứa `admin.quan` |
| UI-17 | P0 | Đăng xuất, mở lại `/admin/staff` bằng URL | Chuyển đến `/login`, không hiện danh sách |
| UI-18 | P0 | Gửi tên không tồn tại `qa_demo` và mật khẩu `dummy` | Vẫn ở `/login`, hiện “Sai tên đăng nhập hoặc mật khẩu.” |
| UI-19 | P0 | Đăng nhập CASHIER, mở trực tiếp `/reports` rồi `/admin/staff` | Vào quầy thu tiền khi đăng nhập. Cả hai URL sau đó đều báo “Bạn không có quyền xem trang này” và không hiện dòng dữ liệu |
| UI-20 | P0 | CASHIER tìm `PT-202612-0001` tại `/collections/receipts` | Đúng một phiếu của A-1201, tổng 1.712.250 đ |
| UI-21 | P1 | RESIDENT_OFFICER tìm A-1201 tại `/residency/apartments`, bấm mã căn | Chi tiết căn A-1201, tầng 12, diện tích 78,5 m² |
| UI-22 | P0 | ACCOUNTANT mở `/billing/invoices`, chọn 12/2026, đọc dòng phí quản lý A-1201 | Phải nộp 588.750 đ, đã nộp 300.000 đ, còn 288.750 đ, trạng thái “Thanh toán một phần” |
| UI-23 | P1 | Đang mở tab của bản cũ, deploy bản mới rồi chọn “Đơn giá” | Trang tự tải lại một lần và mở đúng, không hiện trang trắng |

## Live API · kiểm thử tích hợp với Spring Boot và MySQL

Nạp [dữ liệu QA01](qa01.sql) rồi dùng [live.cjs](live.cjs) theo [hướng dẫn](evidence.md) hoặc làm theo bảng dưới đây. Chạy UI-12 đến UI-15 theo thứ tự. Nếu UI-13 chưa xác nhận được kết quả, tra phiếu và đối chiếu số dư trước khi thử lại.

| Mã | Ưu tiên | Thao tác | Kết quả mong đợi |
| --- | --- | --- | --- |
| UI-08 | P0 | Đăng nhập ADMIN, mở `/admin/staff` | Hiện danh sách có tài khoản cán bộ đã chuẩn bị |
| UI-09 | P0 | Đăng xuất ở UI-08, mở lại `/admin/staff`, kiểm tra `GET /api/v1/auth/me` | Về `/login`, không thấy dữ liệu phiên trước, API trả 401 |
| UI-10 | P0 | CASHIER nhập trực tiếp `/reports` rồi `/admin/staff` | Cả hai lần đều báo thiếu quyền và không hiện dữ liệu |
| UI-11 | P1 | RESIDENT_OFFICER tìm QA01 tại `/residency/apartments`, mở chi tiết và chọn “Sổ hộ khẩu và thành viên” | Căn QA01 có đúng một thành viên “Cư dân QA” trong sổ đang mở |
| UI-12 | P0 | ACCOUNTANT lọc QA01 và tháng hiện tại ở `/billing/invoices`. Ghi “Tổng thực thu” của tháng tại `/reports` thành T | Hóa đơn 100.000 đ, đã nộp 0 đ, còn nợ 100.000 đ |
| UI-13 | P0 | CASHIER vào `/collections/counter`, tra công nợ QA01 đến kỳ thử. Chọn hóa đơn, nhập người nộp “Cư dân QA”, chọn tiền mặt, bấm “Thu tiền và lập phiếu” một lần | Có số phiếu mới, tổng 100.000 đ. Ghi mã phiếu và tra lại, nợ bắt buộc bằng 0 đ |
| UI-14 | P0 | CASHIER tải lại `/collections/receipts`, tra mã vừa ghi, mở chi tiết. Lọc thêm theo căn và ngày thu sau khi xóa mã | Chỉ một phiếu mới cho QA01, đúng khoản phí 100.000 đ, hình thức tiền mặt |
| UI-15 | P0 | ACCOUNTANT mở `/reports`, chọn “Đối chiếu thu phí” từ tháng thử đến tháng thử. Mở “Công nợ theo căn hộ” cùng kỳ, ngày chốt hôm nay | Tổng thực thu bằng T + 100.000 đ. QA01 đã nộp đủ 100.000 đ, còn nợ 0 đ |
