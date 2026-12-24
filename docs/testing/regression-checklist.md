# Regression Checklist · Kiểm thử hồi quy BlueMoon

Dùng một bản cho mỗi lần kiểm tra. Ghi ngày, commit, người chạy, môi trường và đường dẫn [bằng chứng](evidence.md). Đánh dấu khi tất cả điều kiện trong mục đã được xác minh.

## Khởi động và dữ liệu

- [ ] BE-01 — Spring Boot khởi động với MySQL thử, Flyway áp dụng migration và JPA kiểm tra ánh xạ.
- [ ] Xác nhận build UI thành công, `/api/v1/health` trả `UP` và nguồn dữ liệu đúng với đợt kiểm thử.
- [ ] BE-10 — thử mã căn trùng, bộ lọc sai kiểu và PATCH thiếu dữ liệu. Kiểm tra mã HTTP, JSON và dữ liệu nhạy cảm.

## Phiên, phân quyền và tài khoản

- [ ] UI-01–07, UI-18 — kiểm tra chuyển hướng, trường bắt buộc, nhãn, che mật khẩu, màn hình hẹp và đăng nhập.
- [ ] BE-02, UI-09, UI-17 — kiểm tra khóa tạm sau 5 lần sai, đổi mật khẩu, đăng xuất và xác nhận phiên cũ không còn hiệu lực.
- [ ] BE-03, UI-10, UI-19 — thử URL hạn chế bằng tài khoản thủ quỹ. Kiểm tra riêng 401 khi thiếu phiên, 403 khi thiếu quyền và quyền của bốn vai trò ở API.
- [ ] BE-04, UI-08, UI-16 — lọc danh sách cán bộ, tạo, cập nhật liên hệ, khóa và mở khóa tài khoản thử.

## Căn hộ và cư trú

- [ ] BE-05, UI-11, UI-21 — tìm căn, mở sổ, đối chiếu đại diện và thành viên tại ngày chốt.
- [ ] BE-05 — kiểm tra tách sổ, thay đổi đại diện, khai báo tạm vắng trùng ngày và xuất dữ liệu nhân khẩu.

## Phí, giao dịch và báo cáo

- [ ] BE-06, UI-12, UI-22 — kiểm tra kỳ hóa đơn, bộ lọc và trạng thái thanh toán một phần. Lưu tổng thực thu tháng và dư nợ QA01.
- [ ] BE-07, BE-08 — xác minh gửi lại cùng khóa trả phiếu cũ, thay đổi nội dung cùng khóa bị từ chối, tiền thu không vượt dư nợ.
- [ ] BE-12 — nhiều quầy cùng lập phiếu không gặp lỗi 500, số phiếu không trùng.
- [ ] UI-13, UI-14, UI-20 — lập phiếu một lần, tải lại và tra theo mã, căn, ngày. Đối chiếu hình thức và tổng tiền.
- [ ] BE-08, UI-15 — so sánh giao dịch với MySQL. QA01 có một phiếu 100.000 đ, nợ bằng 0 đ, tổng thực thu tháng tăng đúng 100.000 đ.
- [ ] BE-08, BE-09 — kiểm tra giao dịch sát nửa đêm, báo cáo tháng, công nợ, đóng góp và xuất toàn bộ dữ liệu Excel theo bộ lọc.
- [ ] BE-11 — kiểm tra dấu tiếng Việt, nội dung PDF nhiều trang và khả năng đọc lại văn bản.

## Deploy Vercel

- [ ] `npm run check:vercel` trong `ui/` báo đạt.
- [ ] UI-23 — tab đang mở từ bản cũ vẫn chuyển trang được sau khi deploy.
- [ ] Mở thẳng một đường dẫn con như `/billing/invoices` trên địa chỉ Vercel không bị 404.
- [ ] Nút nguồn dữ liệu đúng với `BACKEND_URL`: có thì là “Dữ liệu máy chủ”, không thì là “Dữ liệu mẫu”.

## Kết thúc

- [ ] So khớp mã ca với [danh sách UI](ui-test-cases.md) và [nhóm BE](backend-test-cases.md), lưu log gốc, ảnh và số liệu đối chiếu.
- [ ] Cập nhật [báo cáo thực thi](test-execution-report.md), liên kết [phiếu ghi nhận](bug-report.md) khi cần và hoàn nguyên môi trường thử.
