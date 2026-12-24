# Kế hoạch kiểm thử BlueMoon

Mục tiêu là xác nhận người dùng vào đúng màn hình theo quyền, dữ liệu cư trú được lưu đúng và số tiền trên hóa đơn, biên lai, báo cáo khớp nhau.

- Chạy [UI-01 đến UI-07](ui-test-cases.md) trên Edge với Mock sau mỗi thay đổi đăng nhập hoặc điều hướng. Dùng phiên trình duyệt mới và bản build từ lockfile. Xem [cách chạy](evidence.md).
- Chạy UI-08 đến UI-15 trên Live API với cơ sở dữ liệu thử nghiệm riêng. Chuẩn bị bốn vai trò trong [ma trận quyền](../../ui/src/lib/permissions.ts), căn hộ QA01 có một cư dân, hóa đơn chưa thu 100.000 đồng và kỳ thử chưa có khoản thu khác. Ghi lại số dư trước khi chạy.
- Ưu tiên P0 cho đăng nhập, phân quyền, thu tiền và đối soát. P1 cho kiểm tra biểu mẫu, cư trú và hiển thị. Chạy 13–15 theo thứ tự rồi phục hồi dữ liệu thử. Không dùng thông tin cư dân thật trong ảnh.
- Ghi kết quả từng ca và liên kết lỗi. Khi lỗi được sửa, chạy lại ca lỗi và [nhóm hồi quy liên quan](regression-checklist.md). Chỉ đề xuất phát hành khi đã chạy đủ ca, toàn bộ P0 đạt và không còn lỗi nghiêm trọng ảnh hưởng quyền hoặc dữ liệu.

Phạm vi này chưa đánh giá hiệu năng, bảo mật API hay tương thích đa trình duyệt.
