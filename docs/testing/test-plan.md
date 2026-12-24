# Kế hoạch kiểm thử giao diện BlueMoon

**Mục tiêu** là kiểm tra quyền truy cập theo vai trò, tra cứu đúng căn hộ và đối chiếu từ hóa đơn đến phiếu thu và báo cáo tháng.

| Đợt kiểm thử | Ca cần chạy | Khi nào chạy | Điều kiện bắt đầu |
| --- | --- | --- | --- |
| Mock · tự động | UI-01–07, UI-16–22 | Khi sửa UI và trước khi gửi PR | Build thành công, Edge mở phiên mới, trang đăng nhập hiện “Dữ liệu mẫu (Mock)” |
| Live API · thủ công | UI-08–15 | Khi thay đổi phân quyền hoặc nghiệp vụ và trước phát hành | Backend, UI và MySQL thử nghiệm sẵn sàng, đã lưu trạng thái dữ liệu trước khi thu |

Xem [22 ca kiểm thử](ui-test-cases.md) và [cách chạy, thu bằng chứng](evidence.md). P0 ưu tiên các tình huống có thể chặn đăng nhập, lộ dữ liệu hoặc làm sai số tiền. P1 kiểm tra biểu mẫu, bố cục và tra cứu căn hộ.

## Chuẩn bị dữ liệu

- **Mock** dùng [dữ liệu mẫu của UI](../../ui/src/mock/db.ts). Chọn lần lượt `admin.quan`, `tq.lananh`, `dc.hoangnam` và `kt.thuha` bằng các nút tài khoản dùng thử. Dùng kỳ 12/2026 cho hóa đơn và phiếu thu.
- **Live API** dùng môi trường riêng theo [hướng dẫn chạy dự án](../../README.md). Xác nhận nguồn là “Backend API thật” và có bốn tài khoản đang hoạt động theo [ma trận quyền](../../ui/src/lib/permissions.ts). Đăng xuất trước khi đổi vai trò.
- Tạo dữ liệu thử cho căn `QA01` với một thành viên tên `Cư dân QA` trong sổ hộ đang mở. Chuẩn bị một hóa đơn phí chưa thanh toán 100.000 đ cho tháng hiện tại, không có khoản nợ khác của căn. Đây là dữ liệu cần chuẩn bị thêm ngoài `seed.sql`.
- Chọn kỳ hóa đơn trùng với tháng thu tiền theo giờ Việt Nam. Ghi số liệu đầu kỳ kiểm thử ở UI-12, tránh giao dịch đồng thời và giữ nguyên bộ lọc khi đối chiếu UI-15. Phục hồi dữ liệu thử sau khi lưu bằng chứng.

## Tiêu chí kết thúc

1. Ghi từng ca vào [báo cáo thực thi](test-execution-report.md). **Đạt** khi khớp toàn bộ kỳ vọng, **Lỗi** khi quan sát khác kỳ vọng, **Chưa chạy** khi chưa thực hiện. Nếu bị chặn, ghi rõ nguyên nhân.
2. Với mỗi lỗi, ghi mã ca, bước tái hiện, mức ảnh hưởng và bằng chứng theo [báo cáo lỗi](bug-report.md). Sau khi sửa, chạy lại ca lỗi và [checklist hồi quy](regression-checklist.md).
3. Chỉ đề xuất phát hành khi đã chạy đủ hai đợt, mọi P0 đạt và không còn lỗi nghiêm trọng về quyền hoặc dữ liệu.

Kết quả Mock chỉ phản ánh hành vi trên trình duyệt. Kiểm thử hiệu năng, bảo mật API và tương thích nhiều trình duyệt nằm ngoài kế hoạch này.
