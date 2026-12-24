# BUG-01 · Bấm nhãn Tên đăng nhập không đưa con trỏ vào ô

**Mở · Mức độ nhẹ · UI-06** — [Môi trường chạy](test-execution-report.md), Edge 390 × 844, Mock.

1. Mở /login, nhập qa_demo rồi gõ dummy vào ô mật khẩu.
2. Bấm trực tiếp lên chữ “Tên đăng nhập”.
3. Kiểm tra ô tên có là document.activeElement hay không.

**Mong đợi** con trỏ chuyển vào ô tên để người dùng sửa ngay. **Thực tế** phép kiểm tra trả về false, người dùng cần bấm vào ô nhập. Xem [log dòng 06](evidence/run.txt) và [giao diện trước khi bấm](evidence/05.png).

Trong [LoginPage.tsx](../../ui/src/features/staff/LoginPage.tsx), nhãn đứng riêng và thiếu htmlFor liên kết tới id của ô. Đề xuất liên kết cả hai cặp nhãn và ô nhập. Sau sửa, kiểm tra từng nhãn bằng chuột và chạm, rồi chạy lại UI-02 đến UI-06.
