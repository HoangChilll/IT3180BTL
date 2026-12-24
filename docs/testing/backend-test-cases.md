# Ca kiểm thử backend BlueMoon

Mỗi mã BE đại diện cho một lớp kiểm thử. Tra từng phương thức và từng bộ tham số trong [danh sách Surefire](evidence/backend-cases.tsv). Mỗi dòng dữ liệu của bảng quyền tính là một ca, dù trong ca đó có thử cả bốn vai trò.

| Nhóm | Ưu tiên | Lớp kiểm thử | Thao tác và dữ liệu | Kết quả mong đợi |
| --- | --- | --- | --- | --- |
| BE-01 | P0 | [BackendApplicationTests](../../backend/src/test/java/congnghephanmem/backend/BackendApplicationTests.java) | Khởi động với profile test và MySQL mới | Spring tạo được application context, Flyway và JPA khởi tạo thành công |
| BE-02 | P0 | [AuthApiTests](../../backend/src/test/java/congnghephanmem/backend/staff/AuthApiTests.java) | Đăng nhập, gọi lại phiên, đổi và đặt lại mật khẩu, đăng xuất. Thử sai mật khẩu 5 lần | Không trả thông tin xác thực. Khóa tạm 15 phút từ lần sai thứ 5. Thay đổi quyền hoặc mật khẩu tác động đến phiên đang mở |
| BE-03 | P0 | [ApiPermissionTests](../../backend/src/test/java/congnghephanmem/backend/security/ApiPermissionTests.java) | Gọi các API với 4 vai trò, thử thiếu phiên và gửi riêng header X-User-Id | Thiếu phiên trả 401, sai quyền trả 403. Vai trò được phép vượt qua bước kiểm tra quyền. Header không thay thế phiên |
| BE-04 | P0 | [AdminUserApiTests](../../backend/src/test/java/congnghephanmem/backend/staff/AdminUserApiTests.java) | Lọc cán bộ, tạo tài khoản, khóa, mở khóa và sửa thông tin liên hệ | Tài khoản mới hoạt động, khóa có lý do, mở khóa xóa lý do. PATCH phân biệt trường bị bỏ qua với giá trị null |
| BE-05 | P0 | [ResidencyApiTests](../../backend/src/test/java/congnghephanmem/backend/residency/ResidencyApiTests.java) | Thêm và sửa căn hộ, mở và tách sổ, đổi đại diện, tra thành viên theo ngày và khai báo cư trú | Đúng thành viên và đại diện tại ngày chốt, từ chối thời gian tạm vắng chồng lấn, in được phiếu khai báo |
| BE-06 | P1 | [BillingControllerTests](../../backend/src/test/java/congnghephanmem/backend/billing/BillingControllerTests.java) | Gửi kỳ hợp lệ và thiếu kỳ, lọc đơn giá, phân trang, sửa phương tiện và hóa đơn thu hộ | Kỳ trả đúng định dạng, kích thước trang tối đa 100, đầu vào và xung đột được ánh xạ sang mã lỗi tương ứng |
| BE-07 | P0 | [ReceiptControllerTests](../../backend/src/test/java/congnghephanmem/backend/collection/ReceiptControllerTests.java) | Tra nợ, lập phiếu, gửi lại cùng khóa, tra phiếu không tồn tại và tải PDF | Lập mới trả 201, gửi lại trả 200, phiếu thiếu trả 404. Xác định thủ quỹ từ phiên |
| BE-08 | P0 | [CollectionsReportsApiTests](../../backend/src/test/java/congnghephanmem/backend/collection/CollectionsReportsApiTests.java) | Thu tiền trên MySQL, gửi lại, thay nội dung cùng khóa, thử thu vượt nợ, chốt giao dịch lúc nửa đêm | Không sinh phiếu trùng, từ chối xung đột hoặc thu quá số dư. Phiếu thuộc đúng ngày, số liệu thu, nợ và đóng góp khớp dữ liệu thử |
| BE-09 | P1 | [ReportControllerTests](../../backend/src/test/java/congnghephanmem/backend/report/ReportControllerTests.java) | Yêu cầu JSON, XLSX công nợ, PDF đóng góp và định dạng không hỗ trợ | JSON có phân trang theo yêu cầu, XLSX lấy đủ các dòng, PDF có tên tệp, từ chối định dạng không hợp lệ |
| BE-10 | P0 | [RequestValidationTests](../../backend/src/test/java/congnghephanmem/backend/common/RequestValidationTests.java) | Tạo mã căn trùng, gửi bộ lọc sai kiểu, PATCH trường bắt buộc bằng null và xem hồ sơ cán bộ | Mã trùng trả 409, đầu vào sai trả lỗi JSON, dữ liệu trả về không lộ mật khẩu |
| BE-11 | P1 | [PdfExporterTests](../../backend/src/test/java/congnghephanmem/backend/common/export/PdfExporterTests.java) | Xuất văn bản tiếng Việt và bảng dài sang PDF | Đọc lại đúng dấu tiếng Việt, bảng dài sang trang tiếp theo |
| BE-12 | P0 | [ConcurrentReceiptTests](../../backend/src/test/java/congnghephanmem/backend/collection/ConcurrentReceiptTests.java) | 8 luồng cùng lập 80 phiếu cho 80 căn khác nhau trên MySQL | Không có yêu cầu lỗi, số phiếu không trùng, mọi hóa đơn được thu đủ |

## Đối chiếu với luồng giao diện

| Luồng | UI | Backend | Điều cần kiểm tra chéo |
| --- | --- | --- | --- |
| Phiên và phân quyền | UI-08–10, UI-16–19 | BE-02–04, BE-10 | Sau đăng xuất, trang riêng yêu cầu đăng nhập và `GET /api/v1/auth/me` trả 401. Kiểm tra riêng quyền truy cập API khi UI ẩn chức năng |
| Hồ sơ cư dân | UI-11, UI-21 | BE-05 | Mã căn, sổ hộ và thành viên tại ngày chốt |
| Hóa đơn và thu tiền | UI-12–14, UI-20, UI-22 | BE-06–08 | Mã phiếu, số tiền thu, số lần ghi nhận và số nợ còn lại |
| Báo cáo và xuất tệp | UI-15 | BE-08, BE-09, BE-11 | Số liệu tháng khớp phiếu và MySQL. Kiểm tra xuất PDF, XLSX ở backend |

BE-06, BE-07 và BE-09 kiểm tra controller với dịch vụ giả lập. BE-08 kiểm tra nghiệp vụ thu tiền và báo cáo trên MySQL. Xem [quy trình chạy](evidence.md) và [kết quả](test-execution-report.md).
