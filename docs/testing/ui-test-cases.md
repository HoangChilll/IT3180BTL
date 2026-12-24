# Test case giao diện BlueMoon

Dùng [dữ liệu chuẩn bị](test-plan.md). Các số trong script và log tương ứng hậu tố của mã UI.

| Mã | Ưu tiên | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| UI-01 | P0 | Mở /reports khi chưa đăng nhập | Chuyển đến /login với hai ô nhập |
| UI-02 | P1 | Xóa cả hai giá trị mẫu, bấm Đăng nhập | Ô tên báo thiếu và nhận focus |
| UI-03 | P1 | Nhập qa_demo, để trống mật khẩu, gửi | Ô mật khẩu báo thiếu và nhận focus |
| UI-04 | P1 | Gõ dummy vào mật khẩu | Ô có kiểu password, ký tự được che |
| UI-05 | P1 | Đổi sang 390 × 844 | Trang không cuộn ngang, nút gửi nằm trong chiều cao màn hình |
| UI-06 | P1 | Từ ô mật khẩu, bấm nhãn Tên đăng nhập ở kích thước trên | Con trỏ chuyển sang ô tên |
| UI-07 | P0 | Tải lại /login ở chế độ Mock, gửi giá trị mặc định | Về / và thấy Bảng điều khiển |
| UI-08 | P0 | Đăng nhập ADMIN qua Live API, mở /admin/staff | Hiện danh sách cán bộ |
| UI-09 | P0 | Đăng xuất, quay lại /admin/staff | Yêu cầu đăng nhập lại |
| UI-10 | P0 | Dùng CASHIER mở trực tiếp /reports và /admin/staff | Cả hai trang báo thiếu quyền, không hiện dữ liệu |
| UI-11 | P1 | RESIDENT_OFFICER tìm QA01 tại /residency/apartments, mở chi tiết | Đúng mã và cư dân đã chuẩn bị |
| UI-12 | P0 | ACCOUNTANT vào /billing/invoices, lọc kỳ và QA01 | Đúng hóa đơn, còn nợ 100.000 đồng |
| UI-13 | P0 | CASHIER vào /collections/counter, thu đủ hóa đơn một lần | Thu thành công, ghi nhận mã biên lai, dư nợ bằng 0 |
| UI-14 | P0 | Tải lại /collections/receipts, tra mã vừa ghi | Chỉ một biên lai đúng căn và số tiền |
| UI-15 | P0 | ACCOUNTANT mở /reports, chọn cùng kỳ | Tổng thu tăng 100.000 đồng, công nợ giảm tương ứng |
