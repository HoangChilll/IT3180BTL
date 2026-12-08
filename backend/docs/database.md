# Cơ sở dữ liệu BlueMoon

Căn hộ có nhiều cư dân và có thể được cấp nhiều sổ hộ kế tiếp nhau. Hồ sơ cư dân ghi căn hộ hiện tại, còn lịch sử thành viên ghi thời gian cư dân thuộc từng sổ. Hóa đơn phí và hóa đơn thu hộ xác định khoản căn hộ phải trả theo tháng. Phiếu thu ghi nhận tiền thực thu của một căn hộ. Ví dụ, một phiếu có thể có hai dòng, một dòng thu phí dịch vụ và một dòng thu tiền nước. Khóa ngoại ghép buộc hóa đơn và phiếu thuộc cùng căn hộ. API cần cập nhật số tiền đã trả và đối chiếu tổng các dòng với tổng phiếu trong cùng giao dịch.

Dùng database MySQL 8.4 đã tạo với tài khoản có quyền tạo bảng. Thiết lập `DB_URL` (mặc định `jdbc:mysql://localhost:3306/bluemoon_design`), `DB_USERNAME` và `DB_PASSWORD`, rồi chạy `.\mvnw.cmd spring-boot:run`. Flyway áp dụng migration trước khi Hibernate kiểm tra ánh xạ. Ba nhánh cần giữ nguyên V1 sau khi áp dụng và thống nhất số phiên bản cho các migration tiếp theo.

Dấu — biểu thị không khai báo mặc định hoặc ràng buộc bổ sung. MySQL cho phép nhiều giá trị NULL trong khóa duy nhất.

## `roles`

Danh mục vai trò của cán bộ. Entity Java tương ứng là `Role`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `code` | `varchar(32)` | Không | — | `PRIMARY KEY` | Mã vai trò |
| `name` | `varchar(100)` | Không | — | — | Tên vai trò |

## `users`

Tài khoản đăng nhập của cán bộ. Entity Java tương ứng là `User`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã tài khoản |
| `username` | `varchar(50)` | Không | — | `UNIQUE`<br>`CHECK (char_length(trim(username))>=3)` | Tên đăng nhập |
| `password_hash` | `varchar(255)` | Không | — | — | Mật khẩu đã băm |
| `full_name` | `varchar(100)` | Không | — | — | Họ tên cán bộ |
| `role_code` | `varchar(32)` | Không | — | `REFERENCES roles(code)` | Vai trò được cấp |
| `status` | `varchar(10)` | Không | 'ACTIVE' | `CHECK (status IN ('ACTIVE', 'LOCKED'))` | Trạng thái tài khoản |
| `failed_attempts` | `smallint` | Không | 0 | `CHECK (failed_attempts BETWEEN 0 AND 5)` | Số lần đăng nhập sai |
| `locked_until` | `datetime` | Có | — | — | Hạn khóa |
| `locked_reason` | `varchar(255)` | Có | — | — | Lý do khóa |
| `email` | `varchar(254)` | Có | — | — | Địa chỉ thư điện tử |
| `phone` | `varchar(20)` | Có | — | — | Số điện thoại |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm tạo |
| `last_login_at` | `datetime` | Có | — | — | Lần đăng nhập gần nhất |

## `apartments`

Danh mục căn hộ. Entity Java tương ứng là `Apartment`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã định danh căn hộ |
| `code` | `varchar(20)` | Không | — | `UNIQUE`<br>`CHECK (trim(code)<>'')` | Mã căn hộ |
| `floor` | `smallint` | Không | — | `CHECK (floor BETWEEN 1 AND 30)` | Tầng |
| `area` | `decimal(7,2)` | Không | — | `CHECK (area BETWEEN 30 AND 250)` | Diện tích căn hộ (m²) |
| `apartment_type` | `varchar(16)` | Không | — | `CHECK (apartment_type IN ('1PN', '2PN', '3PN', 'Penthouse'))` | Loại căn hộ |
| `status` | `varchar(12)` | Không | 'VACANT' | `CHECK (status IN ('OCCUPIED', 'VACANT'))` | Tình trạng sử dụng |
| `notes` | `varchar(500)` | Có | — | — | Ghi chú |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm tạo |

## `residents`

Hồ sơ cư dân. Entity Java tương ứng là `Resident`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã cư dân |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)` | Căn hộ của cư dân |
| `full_name` | `varchar(100)` | Không | — | `CHECK (trim(full_name)<>'')` | Họ tên cư dân |
| `cccd` | `char(12)` | Không | — | `UNIQUE`<br>`CHECK (REGEXP_LIKE(cccd, '^[0-9]{12}$', 'c'))` | Số căn cước |
| `dob` | `date` | Không | — | — | Ngày sinh |
| `gender` | `varchar(10)` | Không | — | `CHECK (gender IN ('MALE', 'FEMALE', 'OTHER'))` | Giới tính |
| `relationship` | `varchar(10)` | Không | — | `CHECK (relationship IN ('HEAD', 'SPOUSE', 'CHILD', 'PARENT', 'OTHER'))` | Quan hệ với chủ hộ |
| `phone` | `varchar(20)` | Có | — | — | Số điện thoại |
| `occupation` | `varchar(100)` | Có | — | — | Nghề nghiệp |
| `residency_status` | `varchar(12)` | Không | — | `CHECK (residency_status IN ('PERMANENT', 'TEMPORARY', 'ABSENT', 'MOVED_OUT'))` | Trạng thái cư trú |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm lập hồ sơ |

## `household_books`

Sổ hộ và lịch sử cấp sổ cho căn hộ. Entity Java tương ứng là `HouseholdBook`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã sổ |
| `book_no` | `varchar(40)` | Không | — | `UNIQUE`<br>`CHECK (trim(book_no)<>'')` | Số sổ hộ |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)` | Căn hộ được cấp sổ |
| `issued_on` | `date` | Không | — | — | Ngày cấp |
| `closed_on` | `date` | Có | — | `CHECK (closed_on>issued_on)` | Ngày đóng sổ |
| `source_book_id` | `bigint` | Có | — | `REFERENCES household_books(id)` | Sổ gốc |
| `created_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ lập sổ |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm lập |
| `active_apartment_id` | `bigint` | Có | — | `UNIQUE`<br>`Sinh từ CASE WHEN closed_on IS NULL THEN apartment_id END` | Căn hộ có sổ đang mở |

Ví dụ, nếu căn A101 còn một sổ đang mở, cấp thêm sổ cho A101 sẽ trùng `active_apartment_id`. Đóng sổ cũ để cột này trở thành NULL trước khi cấp sổ mới.

## `household_memberships`

Lịch sử thành viên từng sổ hộ. Entity Java tương ứng là `HouseholdMembership`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã bản ghi thành viên |
| `household_book_id` | `bigint` | Không | — | `REFERENCES household_books(id)` | Sổ hộ |
| `resident_id` | `bigint` | Không | — | `REFERENCES residents(id)`<br>`uq_memberships_resident_date` | Cư dân |
| `relationship` | `varchar(10)` | Không | — | `CHECK (relationship IN ('HEAD', 'SPOUSE', 'CHILD', 'PARENT', 'OTHER'))` | Quan hệ trong sổ |
| `from_date` | `date` | Không | — | `uq_memberships_resident_date` | Ngày bắt đầu |
| `to_date` | `date` | Có | — | `CHECK (to_date>from_date)` | Ngày kết thúc |
| `recorded_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ ghi nhận |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm ghi nhận |
| `active_resident_id` | `bigint` | Có | — | `UNIQUE`<br>`Sinh từ CASE WHEN to_date IS NULL THEN resident_id END` | Cư dân có tư cách thành viên hiện hành |
| `active_head_book_id` | `bigint` | Có | — | `UNIQUE`<br>`Sinh từ CASE WHEN to_date IS NULL AND relationship = 'HEAD' THEN household_book_id END` | Sổ có chủ hộ hiện hành |

- `uq_memberships_resident_date` — `UNIQUE (resident_id, from_date)`.

Một cư dân chỉ có tối đa một dòng chưa kết thúc, và một sổ chỉ có tối đa một chủ hộ chưa kết thúc.

## `representative_history`

Lịch sử người đại diện căn hộ. Entity Java tương ứng là `RepresentativeHistory`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã lần ghi nhận |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)` | Căn hộ được đại diện |
| `resident_name` | `varchar(100)` | Không | — | — | Tên người đại diện |
| `cccd` | `char(12)` | Không | — | `CHECK (REGEXP_LIKE(cccd, '^[0-9]{12}$', 'c'))` | Số căn cước |
| `phone` | `varchar(20)` | Không | — | — | Điện thoại liên hệ |
| `effective_date` | `date` | Không | — | — | Ngày bắt đầu đại diện |
| `end_date` | `date` | Có | — | `CHECK (end_date>effective_date)` | Ngày kết thúc |
| `note` | `varchar(255)` | Có | — | — | Ghi chú |
| `updated_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ cập nhật |
| `active_apartment_id` | `bigint` | Có | — | `UNIQUE`<br>`Sinh từ CASE WHEN end_date IS NULL THEN apartment_id END` | Căn hộ có đại diện hiện hành |

## `residency_events`

Biến động tạm trú, tạm vắng và chuyển đi. Entity Java tương ứng là `ResidencyEvent`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã sự kiện |
| `resident_id` | `bigint` | Không | — | `REFERENCES residents(id)` | Cư dân liên quan |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)`<br>`chk_events_destination` | Căn hộ ban đầu |
| `destination_apartment_id` | `bigint` | Có | — | `REFERENCES apartments(id)`<br>`chk_events_destination` | Căn hộ chuyển đến |
| `event_type` | `varchar(10)` | Không | — | `CHECK (event_type IN ('TEMPORARY', 'ABSENT', 'MOVE'))`<br>`chk_events_move_date`<br>`chk_events_destination` | Loại biến động |
| `from_date` | `date` | Không | — | — | Ngày bắt đầu |
| `to_date` | `date` | Có | — | `CHECK (to_date>=from_date)`<br>`chk_events_move_date` | Ngày kết thúc |
| `reason` | `varchar(500)` | Không | — | — | Lý do biến động |
| `recorded_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ ghi nhận |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm ghi nhận |

- `chk_events_move_date` — `CHECK (event_type <> 'MOVE' OR to_date IS NULL)`.
- `chk_events_destination` — `CHECK (destination_apartment_id IS NULL OR (event_type = 'MOVE' AND destination_apartment_id <> apartment_id))`.

## `fee_rates`

Đơn giá theo loại phí và ngày hiệu lực. Entity Java tương ứng là `FeeRate`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã đơn giá |
| `category` | `varchar(12)` | Không | — | `uq_rates_category_date`<br>`chk_rates_price` | Loại đơn giá |
| `unit_price` | `decimal(15,2)` | Không | — | `chk_rates_price` | Số tiền trên đơn vị |
| `effective_date` | `date` | Không | — | `uq_rates_category_date` | Ngày áp dụng |
| `decision_no` | `varchar(100)` | Không | — | — | Số quyết định |
| `note` | `varchar(255)` | Có | — | — | Ghi chú |
| `updated_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ cập nhật |
| `updated_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm cập nhật |

- `uq_rates_category_date` — `UNIQUE (category, effective_date)`.
- `chk_rates_price` — `CHECK ((category = 'SERVICE' AND unit_price BETWEEN 2500 AND 16500) OR (category = 'MANAGEMENT' AND unit_price >= 7000) OR (category IN ('MOTORBIKE', 'CAR') AND unit_price > 0))`.

## `fee_invoices`

Khoản phí căn hộ phải trả theo tháng. Entity Java tương ứng là `FeeInvoice`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY`<br>`uq_invoices_id_apartment` | Mã hóa đơn |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)`<br>`uq_invoices_apartment_period_type`<br>`uq_invoices_id_apartment` | Căn hộ chịu phí |
| `period` | `date` | Không | — | `CHECK (DAY(period) = 1)`<br>`uq_invoices_apartment_period_type` | Tháng thu phí |
| `fee_type` | `varchar(12)` | Không | — | `CHECK (fee_type IN ('SERVICE', 'MANAGEMENT', 'PARKING'))`<br>`uq_invoices_apartment_period_type` | Loại phí |
| `title` | `varchar(255)` | Không | — | — | Tiêu đề hóa đơn |
| `area_snapshot` | `decimal(7,2)` | Không | — | `CHECK (area_snapshot BETWEEN 30 AND 250)` | Diện tích khi lập hóa đơn |
| `amount` | `decimal(15,0)` | Không | — | `CHECK (amount>0)` | Tổng phí phải trả |
| `paid_amount` | `decimal(15,0)` | Không | 0 | `CHECK (paid_amount BETWEEN 0 AND amount)` | Số tiền đã thu |
| `status` | `varchar(7)` | Có | — | `Sinh từ CASE WHEN paid_amount = 0 THEN 'UNPAID' WHEN paid_amount < amount THEN 'PARTIAL' ELSE 'PAID' END` | Trạng thái thanh toán |
| `generated_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ lập hóa đơn |
| `generated_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm lập hóa đơn |

- `uq_invoices_apartment_period_type` — `UNIQUE (apartment_id, period, fee_type)`.
- `uq_invoices_id_apartment` — `UNIQUE (id, apartment_id)`.

## `fee_invoice_lines`

Chi tiết tính tiền của hóa đơn phí. Entity Java tương ứng là `FeeInvoiceLine`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã dòng hóa đơn |
| `invoice_id` | `bigint` | Không | — | `REFERENCES fee_invoices(id)`<br>`uq_invoice_lines_rate` | Hóa đơn chứa dòng |
| `rate_id` | `bigint` | Không | — | `REFERENCES fee_rates(id)`<br>`uq_invoice_lines_rate` | Đơn giá tham chiếu |
| `description` | `varchar(255)` | Không | — | — | Diễn giải khoản phí |
| `quantity` | `decimal(10,2)` | Không | — | `CHECK (quantity>0)` | Số lượng tính phí |
| `unit_price` | `decimal(15,2)` | Không | — | `CHECK (unit_price>0)` | Đơn giá khi lập hóa đơn |
| `unit_label` | `varchar(20)` | Không | — | — | Đơn vị tính |
| `amount` | `decimal(15,0)` | Có | — | `Sinh từ round(quantity * unit_price, 0)` | Thành tiền làm tròn |

- `uq_invoice_lines_rate` — `UNIQUE (invoice_id, rate_id)`.

## `donation_campaigns`

Đợt vận động đóng góp. Entity Java tương ứng là `DonationCampaign`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã đợt |
| `name` | `varchar(255)` | Không | — | — | Tên đợt đóng góp |
| `purpose` | `varchar(500)` | Không | — | — | Mục đích |
| `organizer` | `varchar(255)` | Không | — | — | Đơn vị tổ chức |
| `start_date` | `date` | Không | — | — | Ngày bắt đầu |
| `end_date` | `date` | Không | — | `CHECK (end_date>=start_date)` | Ngày kết thúc |
| `status` | `varchar(10)` | Không | 'ACTIVE' | `CHECK (status IN ('ACTIVE', 'CLOSED'))` | Trạng thái đợt |
| `created_by` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ tạo đợt |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm tạo |

## `vehicles`

Đăng ký phương tiện theo căn hộ. Entity Java tương ứng là `Vehicle`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY` | Mã phương tiện |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)` | Căn hộ đăng ký |
| `vehicle_type` | `varchar(10)` | Không | — | `CHECK (vehicle_type IN ('MOTORBIKE', 'CAR'))` | Loại xe |
| `license_plate` | `varchar(20)` | Không | — | `UNIQUE` | Biển số |
| `brand_model` | `varchar(100)` | Có | — | — | Hãng và mẫu xe |
| `owner_name` | `varchar(100)` | Không | — | — | Tên chủ xe |
| `registered_date` | `date` | Không | — | — | Ngày đăng ký |
| `end_date` | `date` | Có | — | `CHECK (end_date>=registered_date)` | Ngày ngừng đăng ký |
| `status` | `varchar(10)` | Không | 'ACTIVE' | `CHECK (status IN ('ACTIVE', 'INACTIVE'))` | Trạng thái đăng ký |

## `utility_bills`

Khoản phải thu hộ nhà cung cấp dịch vụ. Entity Java tương ứng là `UtilityBill`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY`<br>`uq_utility_id_apartment` | Mã hóa đơn thu hộ |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)`<br>`uq_utility_id_apartment`<br>`uq_utility_period` | Căn hộ sử dụng |
| `period` | `date` | Không | — | `CHECK (DAY(period) = 1)`<br>`uq_utility_period` | Tháng dịch vụ |
| `utility_type` | `varchar(12)` | Không | — | `CHECK (utility_type IN ('ELECTRICITY', 'WATER', 'INTERNET'))`<br>`uq_utility_period` | Loại dịch vụ |
| `provider` | `varchar(100)` | Không | — | `uq_utility_period` | Nhà cung cấp |
| `amount` | `decimal(15,0)` | Không | — | `CHECK (amount>0)` | Số tiền phải thu |
| `paid_amount` | `decimal(15,0)` | Không | 0 | `CHECK (paid_amount BETWEEN 0 AND amount)` | Số tiền đã thu |
| `status` | `varchar(7)` | Có | — | `Sinh từ CASE WHEN paid_amount = 0 THEN 'UNPAID' WHEN paid_amount < amount THEN 'PARTIAL' ELSE 'PAID' END` | Trạng thái thanh toán |
| `note` | `varchar(255)` | Có | — | — | Ghi chú |
| `created_at` | `datetime` | Không | CURRENT_TIMESTAMP | — | Thời điểm tạo |

- `uq_utility_id_apartment` — `UNIQUE (id, apartment_id)`.
- `uq_utility_period` — `UNIQUE (apartment_id, period, utility_type, provider)`.

## `receipt_sequences`

Bộ đếm cấp số phiếu theo tháng. Entity Java tương ứng là `ReceiptSequence`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `period` | `date` | Không | — | `PRIMARY KEY`<br>`CHECK (DAY(period) = 1)` | Tháng cấp số |
| `last_value` | `smallint` | Không | 0 | `CHECK (last_value BETWEEN 0 AND 9999)` | Số thứ tự đã cấp gần nhất |

## `receipts`

Thông tin chung của một lần thu tiền. Entity Java tương ứng là `Receipt`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY`<br>`uq_receipts_id_apartment` | Mã phiếu |
| `receipt_no` | `varchar(40)` | Không | — | `UNIQUE`<br>`chk_receipt_no` | Số phiếu thu |
| `request_key` | `char(36)` | Không | — | `UNIQUE`<br>`chk_request_key` | Khóa nhận diện yêu cầu thu, chống lập trùng khi gửi lại |
| `apartment_id` | `bigint` | Không | — | `REFERENCES apartments(id)`<br>`uq_receipts_id_apartment` | Căn hộ nộp tiền |
| `apartment_code_snapshot` | `varchar(20)` | Không | — | — | Mã căn tại lúc thu |
| `payer_name` | `varchar(100)` | Không | — | — | Họ tên người nộp |
| `payment_method` | `varchar(16)` | Không | — | `CHECK (payment_method IN ('CASH', 'BANK_TRANSFER'))` | Phương thức thanh toán |
| `payment_date` | `datetime` | Không | — | — | Thời điểm thanh toán |
| `total_amount` | `decimal(15,0)` | Không | — | `CHECK (total_amount>0)` | Tổng tiền trên phiếu |
| `cashier_id` | `bigint` | Không | — | `REFERENCES users(id)` | Cán bộ thu tiền |
| `cashier_name_snapshot` | `varchar(100)` | Không | — | — | Tên cán bộ tại lúc thu |
| `note` | `varchar(255)` | Có | — | — | Ghi chú |
| `allow_public_disclosure` | `boolean` | Không | false | `CHECK (allow_public_disclosure IN (0, 1))` | Đồng ý công khai thông tin |

- `uq_receipts_id_apartment` — `UNIQUE (id, apartment_id)`.
- `chk_receipt_no` — `CHECK (REGEXP_LIKE(receipt_no, '^PT-[1-9][0-9]{3}(0[1-9]|1[0-2])-[0-9]{4}$', 'c') AND right(receipt_no, 4) <> '0000')`.
- `chk_request_key` — `CHECK (REGEXP_LIKE(request_key, '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$', 'c'))`.

## `receipt_items`

Phân bổ tiền trên phiếu cho từng khoản thu. Entity Java tương ứng là `ReceiptItem`.

| Tên cột | Kiểu MySQL | Cho phép NULL | Giá trị mặc định | Khóa/ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `id` | `bigint` | Không | AUTO_INCREMENT | `PRIMARY KEY`<br>`fk_items_receipt`<br>`fk_items_invoice`<br>`fk_items_utility` | Mã dòng phân bổ |
| `receipt_id` | `bigint` | Không | — | `uq_items_receipt_invoice`<br>`uq_items_receipt_utility`<br>`uq_items_receipt_campaign`<br>`fk_items_receipt` | Phiếu thu |
| `apartment_id` | `bigint` | Không | — | `fk_items_receipt`<br>`fk_items_invoice`<br>`fk_items_utility` | Căn hộ của phiếu và khoản phải thu |
| `source_kind` | `varchar(10)` | Không | — | `chk_items_source_kind` | Nguồn khoản thu |
| `invoice_id` | `bigint` | Có | — | `uq_items_receipt_invoice`<br>`fk_items_invoice`<br>`chk_items_source_kind` | Hóa đơn phí |
| `utility_bill_id` | `bigint` | Có | — | `uq_items_receipt_utility`<br>`fk_items_utility`<br>`chk_items_source_kind` | Hóa đơn thu hộ |
| `campaign_id` | `bigint` | Có | — | `REFERENCES donation_campaigns(id)`<br>`uq_items_receipt_campaign`<br>`chk_items_source_kind` | Đợt đóng góp |
| `description` | `varchar(255)` | Không | — | — | Diễn giải khoản thu |
| `period` | `date` | Có | — | `CHECK (DAY(period) = 1)` | Tháng của khoản thu |
| `provider` | `varchar(100)` | Có | — | — | Nhà cung cấp |
| `amount` | `decimal(15,0)` | Không | — | `CHECK (amount>0)` | Tiền phân bổ cho khoản thu |

- `uq_items_receipt_invoice` — `UNIQUE (receipt_id, invoice_id)`.
- `uq_items_receipt_utility` — `UNIQUE (receipt_id, utility_bill_id)`.
- `uq_items_receipt_campaign` — `UNIQUE (receipt_id, campaign_id)`.
- `fk_items_receipt` — `FOREIGN KEY (receipt_id, apartment_id) REFERENCES receipts(id, apartment_id)`.
- `fk_items_invoice` — `FOREIGN KEY (invoice_id, apartment_id) REFERENCES fee_invoices(id, apartment_id)`.
- `fk_items_utility` — `FOREIGN KEY (utility_bill_id, apartment_id) REFERENCES utility_bills(id, apartment_id)`.
- `chk_items_source_kind` — `CHECK ((source_kind = 'INVOICE' AND invoice_id IS NOT NULL AND utility_bill_id IS NULL AND campaign_id IS NULL) OR (source_kind = 'UTILITY' AND invoice_id IS NULL AND utility_bill_id IS NOT NULL AND campaign_id IS NULL) OR (source_kind = 'DONATION' AND invoice_id IS NULL AND utility_bill_id IS NULL AND campaign_id IS NOT NULL))`.

