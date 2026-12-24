# Checklist hồi quy BlueMoon

Sao chép checklist cho từng lần chạy. Ghi ngày, người chạy, commit, trình duyệt, môi trường và đường dẫn bằng chứng. Đánh dấu khi mọi [ca trong nhóm](ui-test-cases.md) đều đạt. Với nhóm chưa đạt, ghi mã ca và lỗi hoặc lý do chưa chạy.

## Mock · sau thay đổi giao diện

- [ ] UI-01, UI-07, UI-16, UI-17 — chuyển hướng đúng, ADMIN mở danh sách cán bộ, đăng xuất xong không vào lại được.
- [ ] UI-02–04, UI-18 — kiểm tra trường bắt buộc, ẩn mật khẩu và từ chối tên không tồn tại.
- [ ] UI-05, UI-06 — không tràn ngang ở 390 px, bấm nhãn đưa con trỏ vào đúng ô. Đối chiếu [BUG-01](bug-report.md).
- [ ] UI-19 — CASHIER vào quầy thu tiền và bị chặn ở cả hai URL hạn chế.
- [ ] UI-20–22 — đúng phiếu thu, hồ sơ căn hộ và hóa đơn thanh toán một phần của A-1201.

## Live API · trước phát hành

- [ ] UI-08–10 — kiểm tra phiên ADMIN, đăng xuất và giới hạn truy cập của CASHIER.
- [ ] UI-11 — cán bộ dân cư xem đúng thành viên của QA01.
- [ ] UI-12 — lưu số nợ ban đầu và tổng thực thu của tháng trước giao dịch.
- [ ] UI-13, UI-14 — thu 100.000 đ một lần, tải lại thấy đúng một phiếu mới.
- [ ] UI-15 — đối chiếu số tiền tăng trên báo cáo và nợ còn lại bằng 0 đ của QA01.
- [ ] Lưu [bằng chứng](evidence.md), phục hồi dữ liệu thử và cập nhật [báo cáo](test-execution-report.md).
