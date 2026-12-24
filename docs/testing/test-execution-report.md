# Báo cáo thực thi kiểm thử BlueMoon · 24/12/2026

| Nhóm kiểm thử | Đạt | Không đạt | Bằng chứng |
| --- | ---: | ---: | --- |
| Backend · 11 lớp JUnit | 136 | 0 | [Maven Surefire](evidence/backend.txt) |
| Giao diện với dữ liệu mẫu | 13 | 1 | [Log Edge](evidence/run.txt) |
| Giao diện kết nối Spring Boot và MySQL | 8 | 0 | [Log Live API](evidence/live.txt) |
| **Tổng cộng 158 ca** | **157** | **1** | [Ảnh và dữ liệu đối chiếu](evidence.md) |

Ca duy nhất không đạt là UI-06. Xem [BUG-01](bug-report.md#bug-01) để tái hiện lỗi. Các lỗi đã sửa trong [nhật ký lỗi](bug-report.md) được thống kê riêng theo lịch sử commit.

## Chạy lại sau khi sửa lỗi

Ngày 24/12/2026, trên Linux với Chrome, commit [`497e587`](https://github.com/HoangChilll/IT3180BTL/commit/497e587f7c36001a07adac08c13b097461860a50). Các bảng phía dưới giữ kết quả của lần chạy đầu trên Windows.

| Nhóm kiểm thử | Đạt | Không đạt |
| --- | ---: | ---: |
| Backend · 12 lớp JUnit | 137 | 0 |
| Giao diện với dữ liệu mẫu | 14 | 0 |
| Giao diện kết nối Spring Boot và MySQL | 8 | 0 |
| **Tổng cộng 159 ca** | **159** | **0** |

UI-06 đã đạt. BE-12 là ca mới cho [BUG-41](bug-report.md#bug-41). Xem [log chạy lại](evidence/chay-lai-sau-sua.txt).

## Kết quả backend

| Mã | Lớp kiểm thử | Số ca đạt | Hành vi đã xác nhận |
| --- | --- | ---: | --- |
| BE-01 | BackendApplicationTests | 1 | Khởi động Spring với cấu hình kiểm thử |
| BE-02 | AuthApiTests | 12 | Đăng nhập, khóa tạm, đổi mật khẩu, thu hồi phiên |
| BE-03 | ApiPermissionTests | 56 | Quyền theo vai trò, phiên bắt buộc và phản hồi 401, 403 |
| BE-04 | AdminUserApiTests | 6 | Quản lý cán bộ, khóa và mở khóa |
| BE-05 | ResidencyApiTests | 27 | Căn hộ, sổ hộ, đại diện và biến động cư trú |
| BE-06 | BillingControllerTests | 13 | Tham số, mã phản hồi và phân trang của phân hệ phí |
| BE-07 | ReceiptControllerTests | 6 | Tra nợ, lập phiếu, gửi lại cùng khóa và tải PDF |
| BE-08 | CollectionsReportsApiTests | 5 | Thu tiền, chống trùng, báo cáo và thời điểm chốt ngày |
| BE-09 | ReportControllerTests | 4 | JSON, PDF và Excel cho báo cáo |
| BE-10 | RequestValidationTests | 4 | Kiểm tra dữ liệu đầu vào và thông tin trả về |
| BE-11 | PdfExporterTests | 2 | Tiếng Việt và phân trang PDF |

Maven hoàn tất trong 41,478 giây. Xem [từng phương thức và bộ tham số](evidence/backend-cases.tsv) và [điều kiện kiểm thử](backend-test-cases.md).

## Kết quả giao diện và tích hợp

| Mã | Kết quả | Quan sát |
| --- | --- | --- |
| UI-01 | Pass | Truy cập báo cáo khi chưa đăng nhập chuyển về `/login` |
| UI-02 | Pass | Ô tên trống nhận con trỏ và báo thiếu dữ liệu |
| UI-03 | Pass | Ô mật khẩu trống nhận con trỏ và báo thiếu dữ liệu |
| UI-04 | Pass | Ký tự trong [ô mật khẩu](evidence/04.png) được che |
| UI-05 | Pass | Trang rộng 390 px, nút đăng nhập nằm trong [khung 390 × 844](evidence/05.png) |
| UI-06 | Fail | Bấm nhãn “Tên đăng nhập” khi đang ở ô mật khẩu. [Log Edge](evidence/run.txt#L7) ghi phần tử nhận focus là `BODY`, [ảnh sau thao tác](evidence/06.png) |
| UI-07 | Pass | ADMIN vào [Bảng điều khiển](evidence/07.png) |
| UI-08 | Pass | ADMIN xem được [9 tài khoản cán bộ](evidence/08.png) |
| UI-09 | Pass | Sau đăng xuất, trang cán bộ đưa về đăng nhập và API kiểm tra phiên trả 401 |
| UI-10 | Pass | CASHIER bị chặn tại `/reports` và `/admin/staff` |
| UI-11 | Pass | [Sổ hộ QA01](evidence/11.png) có đúng một thành viên “Cư dân QA” |
| UI-12 | Pass | [Hóa đơn QA01](evidence/12.png) còn nợ 100.000 đ, chưa nộp khoản nào |
| UI-13 | Pass | API trả 201 và cấp phiếu `PT-202612-0005` cho khoản thu 100.000 đ |
| UI-14 | Pass | Sau tải lại, lọc theo ngày và căn có đúng [một phiếu tiền mặt](evidence/14.png) |
| UI-15 | Pass | Thực thu tăng 100.000 đ, [công nợ QA01](evidence/15.png) về 0 đ |
| UI-16 | Pass | Danh sách mẫu có một dòng `admin.quan` |
| UI-17 | Pass | Mở trang cán bộ sau đăng xuất yêu cầu đăng nhập lại |
| UI-18 | Pass | Tên không tồn tại bị từ chối, giữ nguyên trang đăng nhập |
| UI-19 | Pass | Thủ quỹ bị chặn ở trang báo cáo và [trang cán bộ](evidence/19.png) |
| UI-20 | Pass | [Phiếu PT-202612-0001](evidence/20.png) của A-1201 có tổng 1.712.250 đ |
| UI-21 | Pass | Chi tiết căn A-1201 hiện tầng 12, diện tích 78,5 m² |
| UI-22 | Pass | [Phí quản lý A-1201](evidence/22.png) còn 288.750 đ sau khi nộp 300.000 đ |

## Đối soát phiếu PT-202612-0005

| Chỉ tiêu tháng 12/2026 | [Trước thu](evidence/12-report.png) | [Sau thu](evidence/15-report.png) |
| --- | ---: | ---: |
| Tổng thực thu toàn tòa nhà | 3.390.000 đ | 3.490.000 đ |
| QA01 đã nộp | 0 đ | 100.000 đ |
| QA01 còn nợ | 100.000 đ | 0 đ |

[Truy vấn MySQL](evidence/mysql.txt) xác nhận một phiếu liên kết với hóa đơn, tổng các dòng thu 100.000 đ và trạng thái hóa đơn `PAID`.

**Môi trường thực thi** · Mã ứng dụng `5b817c8`, Windows, JDK 21.0.12, Spring Boot 4.2.0, MySQL 8.4, Node 24.19.0, Edge 159.0.4402.78, Playwright Core 1.67.0-alpha-2026-12-17. Build TypeScript và Vite thành công. [Hướng dẫn chạy lại](evidence.md).
