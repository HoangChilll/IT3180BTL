# Bug Report · Phiếu ghi nhận lỗi BlueMoon

Sao chép biểu mẫu cho từng vấn đề. Gắn mã [ca UI](ui-test-cases.md) hoặc [nhóm backend](backend-test-cases.md) kèm tên phương thức JUnit để người xác minh tìm đúng kịch bản.

| Trường | Thông tin cần điền |
| --- | --- |
| Mã và tiêu đề | BUG-… · thao tác, kết quả bất thường và màn hình hoặc API |
| Liên kết | Mã UI / BE, issue, commit phát hiện, ngày, người ghi nhận |
| Phân hệ | Đăng nhập, cán bộ, cư trú, phí, thu tiền, báo cáo hoặc xuất tệp |
| Thành phần | UI Mock, UI Live, API, cơ sở dữ liệu hoặc nhiều thành phần |
| Môi trường | Trình duyệt và kích thước cửa sổ, phiên bản backend, MySQL, múi giờ |
| Tác động và ưu tiên | Vai trò bị ảnh hưởng, số bản ghi hoặc số tiền liên quan, có cách thao tác tạm hay không |
| Trạng thái | Mới ghi nhận → Đang xử lý → Chờ kiểm tra lại → Đã đóng hoặc Mở lại |

## Tái hiện

1. Ghi vai trò, trạng thái phiên, dữ liệu ban đầu và điều kiện để bắt đầu lại từ cùng trạng thái.
2. Liệt kê từng lần bấm hoặc từng yêu cầu HTTP theo thứ tự, kèm tham số và dữ liệu thử.
3. Ghi riêng **kết quả mong đợi** và **kết quả thực tế**. Nêu số lần tái hiện trên tổng số lần thử.

## Bằng chứng theo thành phần

| Thành phần | Đính kèm |
| --- | --- |
| Giao diện | URL, bộ lọc, ảnh trước và sau thao tác, thông báo hiển thị |
| Backend | Phương thức HTTP, đường dẫn, dữ liệu gửi đã ẩn thông tin nhạy cảm, mã HTTP, mã nghiệp vụ, thời điểm và log liên quan |
| MySQL và tích hợp | Mã căn thử, kỳ, mã phiếu, số dòng, trạng thái và số dư trước/sau. Kiểm tra phiếu đã tồn tại trước khi gửi lại yêu cầu thu tiền |

Không đính kèm mật khẩu, cookie, token hoặc thông tin thật của cư dân. Xem [cách lưu bằng chứng](evidence.md).

## Xác minh bản sửa

- [ ] Ghi commit sửa, người kiểm tra và ngày kiểm tra.
- [ ] Tái hiện lại trên cùng điều kiện, ghi kết quả và liên kết bằng chứng mới.
- [ ] Chạy các mục liên quan trong [checklist hồi quy](regression-checklist.md), bao gồm cả UI và API nếu chung một luồng.
- [ ] Xác nhận dữ liệu sau kiểm thử, đóng hoặc mở lại phiếu kèm lý do.
