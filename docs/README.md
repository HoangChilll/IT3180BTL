# Cơ sở dữ liệu và UML — BlueMoon

**Vũ Trọng Quốc Khánh — Nhóm 27, IT3180 — 28/11/2026**

## Cơ sở dữ liệu

Backend dùng MySQL 8.4. Flyway tạo 17 bảng nghiệp vụ từ [migration V1](../backend/src/main/resources/db/migration/V1__init_bluemoon_schema.sql), sau đó Hibernate kiểm tra ánh xạ entity.

| Tệp | Nội dung |
| --- | --- |
| [Migration V1](../backend/src/main/resources/db/migration/V1__init_bluemoon_schema.sql) | Câu lệnh tạo bảng, cũng dùng để khởi tạo cơ sở dữ liệu độc lập |
| [DATA_DICTIONARY.md](DATA_DICTIONARY.md) | Kiểu dữ liệu, khóa, ràng buộc và ý nghĩa từng cột |
| [seed.sql](seed.sql) | Dữ liệu mẫu về cán bộ, căn hộ, sổ hộ, cư dân, hóa đơn và phiếu thu |

### Khởi tạo để chạy backend

Trong MySQL, tạo cơ sở dữ liệu trống bằng lệnh sau.

```sql
CREATE DATABASE bluemoon_design CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

Thiết lập `DB_USERNAME` và `DB_PASSWORD` cho tài khoản có quyền tạo bảng. Nếu dùng địa chỉ khác `jdbc:mysql://localhost:3306/bluemoon_design`, đặt thêm `DB_URL`. Từ thư mục `backend`, chạy `.\mvnw.cmd spring-boot:run` để Flyway áp dụng migration.

Để nạp dữ liệu mẫu lần đầu sau khi Flyway tạo bảng, mở MySQL từ thư mục gốc dự án, chọn cơ sở dữ liệu bằng `USE bluemoon_design;` rồi chạy `SOURCE docs/seed.sql;`. Đặt `DEMO_ACCOUNT_PASSWORD` khi chạy backend để đăng nhập được bằng tài khoản mẫu; riêng bốn tài khoản `demo.*` luôn bị khóa.

### Đối chiếu dữ liệu mẫu

- Căn P501 có hai thành viên trong sổ hộ. Mỗi căn hộ có tối đa một sổ đang mở và mỗi sổ có tối đa một chủ hộ hiện hành.
- Phiếu `PT-202611-0001` của P501 gồm 755.000 đồng phí dịch vụ và 100.000 đồng đóng góp. Phiếu `PT-202611-0002` thu 200.000 đồng phí quản lý, còn phải thu 328.500 đồng.
- Bảng `receipt_sequences` lưu số thứ tự phiếu cuối đã cấp theo tháng. Sau hai phiếu mẫu, `last_value` của tháng 11/2026 bằng 2. Khi thu tiền, API cần lưu phiếu và chi tiết, đối chiếu tổng tiền và cập nhật công nợ trong cùng giao dịch.

## Sơ đồ

Các sơ đồ được lưu dưới dạng ảnh **SVG**, có thể mở trực tiếp trên GitHub hoặc phóng to để xem chi tiết.

| Sơ đồ | Ảnh |
| --- | --- |
| Kiến trúc phân tầng | [SVG](so-do/01-kien-truc.svg) |
| Phân rã chức năng (FDD) | [SVG](so-do/02-fdd.svg) |
| Use case tổng quan | [SVG](so-do/03-use-case-tong-quan.svg) |
| Use case dân cư | [SVG](so-do/04-use-case-dan-cu.svg) |
| Use case tài chính | [SVG](so-do/05-use-case-tai-chinh.svg) |
| Lớp miền dân cư | [SVG](so-do/06-class-dan-cu.svg) |
| Lớp miền tài chính | [SVG](so-do/07-class-tai-chinh.svg) |
| Lớp Controller/Service/Repository | [SVG](so-do/08-class-service.svg) |
| Sequence đăng nhập | [SVG](so-do/09-sequence-dang-nhap.svg) |
| Sequence thêm nhân khẩu | [SVG](so-do/10-sequence-nhan-khau.svg) |
| Sequence lập bảng kê | [SVG](so-do/11-sequence-lap-bang-ke.svg) |
| Sequence thu phí | [SVG](so-do/12-sequence-thu-phi.svg) |
| Sequence báo cáo | [SVG](so-do/13-sequence-bao-cao.svg) |
| Sequence đổi đại diện | [SVG](so-do/14-sequence-doi-dai-dien.svg) |
| ERD tài khoản và dân cư | [SVG](so-do/15-erd-dan-cu.svg) |
| ERD tài chính | [SVG](so-do/16-erd-tai-chinh.svg) |

## Lưu ý về yêu cầu

Thiết kế đang cho kế toán cấu hình giá theo US-08 và hỗ trợ nộp phí một phần theo US-12. Hai điểm này khác với SRS §4.1 và UC004, nên cần chốt trước khi viết phần xử lý. Tài khoản sai mật khẩu 5 lần sẽ bị khóa tạm 15 phút; việc công khai tên người đóng góp cần có sự đồng ý.

## Kiểm thử phần mềm BlueMoon

| Tài liệu | Nội dung |
| --- | --- |
| [Test Plan](testing/test-plan.md) | Môi trường, dữ liệu và thứ tự kiểm thử |
| [UI Test Cases](testing/ui-test-cases.md) | Đăng nhập, phân quyền, cư dân và luồng thu tiền qua API |
| [Backend Test Cases](testing/backend-test-cases.md) | Kiểm tra tầng web, nghiệp vụ, phân quyền, MySQL và xuất tệp |
| [Test Execution Report](testing/test-execution-report.md) | Kết quả theo nhóm và đối chiếu giao dịch QA01 |
| [Bug Report](testing/bug-report.md) | Biểu mẫu ghi nhận và xác minh lỗi UI, API và dữ liệu |
| [Evidence](testing/evidence.md) | Ảnh, log, truy vấn đối soát và cách chạy lại |
| [Regression Checklist](testing/regression-checklist.md) | Các bước kiểm tra lại sau thay đổi |
