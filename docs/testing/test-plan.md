# Kế hoạch kiểm thử phần mềm BlueMoon

Kiểm tra bốn vai trò của ban quản trị từ lúc đăng nhập đến khi tra cứu hồ sơ, lập phiếu và đối chiếu số tiền trên báo cáo. Với mỗi giao dịch, kiểm tra cả dữ liệu hiển thị, phản hồi API và thay đổi trong MySQL.

## Thứ tự thực hiện

| Đợt | Kiểm tra | Điều kiện bắt đầu | Bằng chứng cần lưu |
| --- | --- | --- | --- |
| 1. Backend | [BE-01–11](backend-test-cases.md) · khởi động, xác thực, nghiệp vụ, hợp đồng API và xuất tệp | JDK 21, Maven Wrapper, Docker chạy được MySQL 8.4 qua Testcontainers | Kết quả Surefire theo lớp và từng ca |
| 2. UI Mock | [UI-01–07 và UI-16–22](ui-test-cases.md) · đăng nhập, nhập liệu, bố cục, quyền và tra cứu | Build UI thành công, Edge mở phiên mới, nguồn “Dữ liệu mẫu (Mock)” | Log trình duyệt và ảnh giao diện |
| 3. Tích hợp | [UI-08–15](ui-test-cases.md) · trình duyệt → Spring Boot → MySQL | API health trả `UP`, nguồn “Backend API thật”, cơ sở dữ liệu thử riêng | Mã HTTP, số phiếu, ảnh trước và sau thu, kết quả SQL |

Chạy đợt 1 khi sửa backend, đợt 2 khi sửa UI và cả ba đợt khi thay đổi quyền, phiên hoặc nghiệp vụ thu tiền. Xem [cách chạy lại](evidence.md).

## Dữ liệu và vai trò

- **Backend** dùng profile `test` với [cấu hình Testcontainers](../../backend/src/test/resources/application-test.properties). Các ca kiểm tra tầng web dùng dịch vụ giả lập. Các ca tích hợp dùng dữ liệu mà từng lớp test chuẩn bị.
- **Mock** dùng [dữ liệu trong trình duyệt](../../ui/src/mock/db.ts), căn A-1201 và kỳ 12/2026.
- **Live API** khởi tạo một MySQL riêng, chạy Flyway, nạp [seed.sql](../seed.sql) rồi [qa01.sql](qa01.sql) một lần. QA01 có một thành viên và một hóa đơn thử 100.000 đ chưa thu. Hóa đơn được tạo sẵn để kiểm tra thanh toán. Việc tính đơn giá cần được kiểm tra riêng.
- Dùng `admin.quan` để quản lý tài khoản, `dc.hoangnam` để xem sổ hộ, `kt.thuha` để kiểm tra hóa đơn và báo cáo, `tq.lananh` để thu tiền. Đối chiếu [quyền UI](../../ui/src/lib/permissions.ts) với BE-03.
- Chạy UI-12–15 trong cùng tháng theo giờ Việt Nam, không có giao dịch đồng thời. Lưu tổng thu ban đầu T. Sau khi thu, kỳ vọng đúng một phiếu, tổng mới bằng T + 100.000 đ và nợ QA01 bằng 0 đ.

## Đánh giá và bàn giao

- **P0** ưu tiên xác thực, phân quyền, tính toàn vẹn dữ liệu và đối soát tiền. **P1** kiểm tra biểu mẫu, trình bày, lọc và định dạng tệp.
- Một ca đạt khi đáp ứng tất cả điều kiện mong đợi. Tiếp tục các ca độc lập nếu một bước gặp sự cố. Chỉ chạy bước phụ thuộc khi đã có đủ dữ liệu đầu vào.
- Ghi nhận kết quả theo mã ca vào [báo cáo thực thi](test-execution-report.md). Dùng [mẫu báo lỗi](bug-report.md) khi cần tái hiện và [checklist hồi quy](regression-checklist.md) khi kiểm tra lại.
- Trước khi phát hành, đối chiếu log gốc của các ca P0 với danh sách ca dự kiến. Không dùng riêng số ca đạt để quyết định phát hành.
- Lưu bằng chứng đã loại thông tin nhạy cảm, sau đó hoàn nguyên hoặc hủy môi trường thử riêng. Không tái sử dụng dữ liệu giao dịch của lần trước.
