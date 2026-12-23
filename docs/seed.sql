-- Chỉ nạp vào CSDL demo trống sau Flyway. Dữ liệu minh họa tại ngày 21/12/2026.
SET NAMES utf8mb4;
SET time_zone = '+00:00';
START TRANSACTION;

INSERT INTO roles (code, name) VALUES
('ADMIN', 'Trưởng Ban quản trị'), ('ACCOUNTANT', 'Kế toán'),
('CASHIER', 'Thủ quỹ'), ('RESIDENT_OFFICER', 'Cán bộ dân cư');

INSERT INTO users (id, username, password_hash, full_name, role_code, status, locked_reason, created_at) VALUES
(1, 'demo.admin', '!DISABLED_DEMO_ACCOUNT!', 'Quản trị mẫu', 'ADMIN', 'LOCKED', 'Tài khoản dữ liệu mẫu, không dùng đăng nhập', '2026-11-01'),
(2, 'demo.accountant', '!DISABLED_DEMO_ACCOUNT!', 'Kế toán mẫu', 'ACCOUNTANT', 'LOCKED', 'Tài khoản dữ liệu mẫu, không dùng đăng nhập', '2026-11-01'),
(3, 'demo.cashier', '!DISABLED_DEMO_ACCOUNT!', 'Thủ quỹ mẫu', 'CASHIER', 'LOCKED', 'Tài khoản dữ liệu mẫu, không dùng đăng nhập', '2026-11-01'),
(4, 'demo.resident', '!DISABLED_DEMO_ACCOUNT!', 'Cán bộ dân cư mẫu', 'RESIDENT_OFFICER', 'LOCKED', 'Tài khoản dữ liệu mẫu, không dùng đăng nhập', '2026-11-01');

-- Tài khoản dùng thử. Không lưu mật khẩu dùng chung: mật khẩu ban đầu lấy từ biến môi trường DEMO_ACCOUNT_PASSWORD.
INSERT INTO users (id, username, password_hash, full_name, role_code, status, email, phone, created_at, last_login_at) VALUES
(5, 'admin.quan', '!DISABLED_DEMO_ACCOUNT!', 'Nguyễn Minh Quân', 'ADMIN', 'ACTIVE', 'quan@example.com', '0900000005', '2026-11-01', '2026-12-20 01:15:00'),
(6, 'kt.thuha', '!DISABLED_DEMO_ACCOUNT!', 'Trần Thị Thu Hà', 'ACCOUNTANT', 'ACTIVE', 'thuha@example.com', '0900000006', '2026-11-01', '2026-12-20 02:05:00'),
(7, 'tq.lananh', '!DISABLED_DEMO_ACCOUNT!', 'Hoàng Lan Anh', 'CASHIER', 'ACTIVE', 'lananh@example.com', '0900000007', '2026-11-01', '2026-12-20 01:50:00'),
(8, 'dc.hoangnam', '!DISABLED_DEMO_ACCOUNT!', 'Lê Hoàng Nam', 'RESIDENT_OFFICER', 'ACTIVE', 'hoangnam@example.com', '0900000008', '2026-11-01', '2026-12-19 10:20:00'),
(9, 'dc.minhan', '!DISABLED_DEMO_ACCOUNT!', 'Phạm Minh An', 'RESIDENT_OFFICER', 'ACTIVE', 'minhan@example.com', NULL, '2026-12-19', NULL);

INSERT INTO apartments (id, code, floor, area, apartment_type, status, created_at) VALUES
(1, 'P501', 5, 75.50, '2PN', 'OCCUPIED', '2026-11-01'),
(2, 'P502', 5, 90.00, '3PN', 'OCCUPIED', '2026-11-01'),
(3, 'P601', 6, 60.00, '1PN', 'VACANT', '2026-11-01'),
(4, 'P602', 6, 45.00, '1PN', 'OCCUPIED', '2026-11-01'),
(5, 'P3001', 30, 250.00, 'Penthouse', 'OCCUPIED', '2026-11-01'),
(6, 'P101', 1, 30.00, '1PN', 'VACANT', '2026-11-01');

INSERT INTO residents (id, apartment_id, full_name, cccd, dob, gender, relationship, residency_status, created_at) VALUES
(1, 1, 'Cư dân mẫu A', '000000000001', '1990-01-01', 'MALE', 'HEAD', 'PERMANENT', '2026-11-01'),
(2, 1, 'Cư dân mẫu B', '000000000002', '1992-02-02', 'FEMALE', 'SPOUSE', 'PERMANENT', '2026-11-01'),
(3, 2, 'Cư dân mẫu C', '000000000003', '1988-03-03', 'OTHER', 'HEAD', 'PERMANENT', '2026-11-01');

INSERT INTO residents (id, apartment_id, full_name, cccd, dob, gender, relationship, phone, occupation, residency_status, created_at) VALUES
(4, 1, 'Nguyễn An Nhiên', '000000000014', '2016-09-05', 'FEMALE', 'CHILD', NULL, 'Học sinh', 'PERMANENT', '2026-11-01'),
(5, 1, 'Trần Thị Mai', '000000000005', '1959-04-12', 'FEMALE', 'PARENT', '0910000005', 'Nghỉ hưu', 'PERMANENT', '2026-11-01'),
(6, 2, 'Lý Minh Anh', '000000000006', '2004-02-29', 'OTHER', 'OTHER', '0910000006', 'Sinh viên', 'TEMPORARY', '2026-12-05'),
(7, 4, 'Phạm Quốc Huy', '000000000007', '1998-06-11', 'MALE', 'HEAD', '0910000007', 'Kỹ sư', 'PERMANENT', '2026-11-01'),
(8, 5, 'Đặng Thu Hà', '000000000008', '1980-10-23', 'FEMALE', 'HEAD', '0910000008', 'Bác sĩ', 'PERMANENT', '2026-12-01'),
(9, 5, 'Vũ Minh Đức', '000000000009', '1978-07-16', 'MALE', 'SPOUSE', '0910000009', 'Kiến trúc sư', 'ABSENT', '2026-12-01'),
(10, 5, 'Vũ Gia Bảo', '000000000010', '2024-01-10', 'MALE', 'CHILD', NULL, NULL, 'PERMANENT', '2026-12-01'),
(11, 6, 'Bùi Ngọc Lan', '000000000011', '1995-05-01', 'FEMALE', 'HEAD', '0910000011', 'Giáo viên', 'MOVED_OUT', '2026-11-01'),
(12, 2, 'Đỗ Minh Anh', '000000000012', '2002-08-19', 'FEMALE', 'OTHER', '0910000012', 'Nhân viên', 'PERMANENT', '2026-11-01');

INSERT INTO household_books (id, book_no, apartment_id, issued_on, created_by, created_at) VALUES
(1, 'SH-P501', 1, '2026-11-01', 4, '2026-11-01'),
(2, 'SH-P502', 2, '2026-11-01', 4, '2026-11-01');

-- P602 tách từ P502. P101 đã đóng sổ, P601 chưa từng có hộ.
INSERT INTO household_books (id, book_no, apartment_id, issued_on, closed_on, source_book_id, created_by, created_at) VALUES
(3, 'SH-P602', 4, '2026-12-01', NULL, 2, 8, '2026-12-01'),
(4, 'SH-P3001', 5, '2026-12-01', NULL, NULL, 8, '2026-12-01'),
(5, 'SH-P101', 6, '2026-11-01', '2026-11-30', NULL, 8, '2026-11-01');

INSERT INTO household_memberships (household_book_id, resident_id, relationship, from_date, to_date, recorded_by, created_at) VALUES
(2, 7, 'OTHER', '2026-11-01', '2026-12-01', 8, '2026-11-01'),
(5, 11, 'HEAD', '2026-11-01', '2026-11-30', 8, '2026-11-01');

INSERT INTO household_memberships (household_book_id, resident_id, relationship, from_date, recorded_by, created_at) VALUES
(1, 1, 'HEAD', '2026-11-01', 4, '2026-11-01'),
(1, 2, 'SPOUSE', '2026-11-01', 4, '2026-11-01'),
(2, 3, 'HEAD', '2026-11-01', 4, '2026-11-01'),
(1, 4, 'CHILD', '2026-11-01', 8, '2026-11-01'),
(1, 5, 'PARENT', '2026-11-01', 8, '2026-11-01'),
(2, 6, 'OTHER', '2026-12-05', 8, '2026-12-05'),
(3, 7, 'HEAD', '2026-12-01', 8, '2026-12-01'),
(4, 8, 'HEAD', '2026-12-01', 8, '2026-12-01'),
(4, 9, 'SPOUSE', '2026-12-01', 8, '2026-12-01'),
(4, 10, 'CHILD', '2026-12-01', 8, '2026-12-01'),
(2, 12, 'OTHER', '2026-11-01', 8, '2026-11-01');

INSERT INTO representative_history
(apartment_id, resident_name, cccd, phone, effective_date, end_date, updated_by) VALUES
(1, 'Đại diện mẫu trước', '000000000004', '0000000000', '2026-10-01', '2026-11-01', 4),
(1, 'Cư dân mẫu A', '000000000001', '0000000001', '2026-11-01', NULL, 4),
(2, 'Cư dân mẫu C', '000000000003', '0000000003', '2026-11-01', NULL, 4),
(4, 'Phạm Quốc Huy', '000000000007', '0910000007', '2026-12-01', NULL, 8),
(5, 'Đặng Thu Hà', '000000000008', '0910000008', '2026-12-01', NULL, 8),
(6, 'Bùi Ngọc Lan', '000000000011', '0910000011', '2026-11-01', '2026-11-30', 8);

INSERT INTO residency_events (resident_id, apartment_id, event_type, from_date, to_date, reason, recorded_by, created_at)
VALUES (2, 1, 'ABSENT', '2026-11-20', '2026-11-28', 'Khai báo tạm vắng mẫu', 4, '2026-11-20');

INSERT INTO residency_events (resident_id, apartment_id, destination_apartment_id, event_type, from_date, to_date, reason, recorded_by, created_at) VALUES
(6, 2, NULL, 'TEMPORARY', '2026-12-05', '2027-06-30', 'Ở nhờ trong học kỳ', 8, '2026-12-05'),
(7, 2, 4, 'MOVE', '2026-12-01', NULL, 'Tách hộ sang P602', 8, '2026-12-01'),
(9, 5, NULL, 'ABSENT', '2026-12-15', '2027-01-15', 'Công tác xa', 8, '2026-12-15'),
(11, 6, NULL, 'MOVE', '2026-11-30', NULL, 'Chuyển khỏi chung cư', 8, '2026-11-30');

INSERT INTO fee_rates (id, category, unit_price, effective_date, decision_no, updated_by, updated_at) VALUES
(1, 'SERVICE', 10000, '2026-11-01', 'DEMO-QD-01', 1, '2026-11-01'),
(2, 'MANAGEMENT', 7000, '2026-11-01', 'DEMO-QD-01', 1, '2026-11-01'),
(3, 'MOTORBIKE', 70000, '2026-11-01', 'DEMO-QD-01', 1, '2026-11-01'),
(4, 'CAR', 1200000, '2026-11-01', 'DEMO-QD-01', 1, '2026-11-01'),
(5, 'SERVICE', 11000, '2026-12-01', 'DEMO-QD-02', 5, '2026-11-29');

INSERT INTO vehicles (apartment_id, vehicle_type, license_plate, brand_model, owner_name, registered_date, end_date, status) VALUES
(1, 'MOTORBIKE', '29A1-10001', 'Honda Vision', 'Cư dân mẫu A', '2026-12-01', NULL, 'ACTIVE'),
(1, 'MOTORBIKE', '29A1-10002', 'Honda Wave', 'Cư dân mẫu B', '2026-12-01', NULL, 'ACTIVE'),
(1, 'CAR', '30A-10003', 'Toyota Vios', 'Cư dân mẫu A', '2026-12-01', NULL, 'ACTIVE'),
(2, 'MOTORBIKE', '29B1-10004', NULL, 'Cư dân mẫu C', '2026-11-01', '2026-11-30', 'INACTIVE'),
(4, 'MOTORBIKE', '29C1-10005', 'Yamaha Janus', 'Phạm Quốc Huy', '2026-12-01', NULL, 'ACTIVE'),
(5, 'CAR', '30B-10006', 'Mazda 3', 'Đặng Thu Hà', '2026-12-01', NULL, 'ACTIVE');

INSERT INTO fee_invoices (id, apartment_id, period, fee_type, title, area_snapshot, amount, paid_amount, generated_by, generated_at) VALUES
(1, 1, '2026-11-01', 'SERVICE', 'Phí dịch vụ tháng 11/2026', 75.50, 755000, 755000, 2, '2026-11-01'),
(2, 1, '2026-11-01', 'MANAGEMENT', 'Phí quản lý tháng 11/2026', 75.50, 528500, 200000, 2, '2026-11-01'),
(3, 2, '2026-11-01', 'SERVICE', 'Phí dịch vụ tháng 11/2026', 90.00, 900000, 0, 2, '2026-11-01');

INSERT INTO fee_invoice_lines (invoice_id, rate_id, description, quantity, unit_price, unit_label) VALUES
(1, 1, 'Dịch vụ theo diện tích', 75.50, 10000, 'm²'),
(2, 2, 'Quản lý theo diện tích', 75.50, 7000, 'm²'),
(3, 1, 'Dịch vụ theo diện tích', 90.00, 10000, 'm²');

-- Tháng 12: P501 còn nợ, P502 chưa nộp, P602 đã nộp đủ, P3001 nộp một phần.
INSERT INTO fee_invoices (id, apartment_id, period, fee_type, title, area_snapshot, amount, paid_amount, generated_by, generated_at) VALUES
(4, 2, '2026-11-01', 'MANAGEMENT', 'Phí quản lý tháng 11/2026', 90, 630000, 0, 6, '2026-11-01'),
(5, 2, '2026-11-01', 'PARKING', 'Phí gửi xe tháng 11/2026', 90, 70000, 0, 6, '2026-11-01'),
(6, 1, '2026-12-01', 'SERVICE', 'Phí dịch vụ tháng 12/2026', 75.50, 830500, 0, 6, '2026-12-01'),
(7, 1, '2026-12-01', 'MANAGEMENT', 'Phí quản lý tháng 12/2026', 75.50, 528500, 0, 6, '2026-12-01'),
(8, 1, '2026-12-01', 'PARKING', 'Phí gửi xe tháng 12/2026', 75.50, 1340000, 340000, 6, '2026-12-01'),
(9, 2, '2026-12-01', 'SERVICE', 'Phí dịch vụ tháng 12/2026', 90, 990000, 0, 6, '2026-12-01'),
(10, 2, '2026-12-01', 'MANAGEMENT', 'Phí quản lý tháng 12/2026', 90, 630000, 0, 6, '2026-12-01'),
(11, 4, '2026-12-01', 'SERVICE', 'Phí dịch vụ tháng 12/2026', 45, 495000, 495000, 6, '2026-12-01'),
(12, 4, '2026-12-01', 'MANAGEMENT', 'Phí quản lý tháng 12/2026', 45, 315000, 315000, 6, '2026-12-01'),
(13, 4, '2026-12-01', 'PARKING', 'Phí gửi xe tháng 12/2026', 45, 70000, 70000, 6, '2026-12-01'),
(14, 5, '2026-12-01', 'SERVICE', 'Phí dịch vụ tháng 12/2026', 250, 2750000, 1000000, 6, '2026-12-01'),
(15, 5, '2026-12-01', 'MANAGEMENT', 'Phí quản lý tháng 12/2026', 250, 1750000, 0, 6, '2026-12-01'),
(16, 5, '2026-12-01', 'PARKING', 'Phí gửi xe tháng 12/2026', 250, 1200000, 0, 6, '2026-12-01');

INSERT INTO fee_invoice_lines (invoice_id, rate_id, description, quantity, unit_price, unit_label) VALUES
(4, 2, 'Quản lý theo diện tích', 90, 7000, 'm²'),
(5, 3, 'Gửi xe máy', 1, 70000, 'xe'),
(6, 5, 'Dịch vụ theo diện tích', 75.50, 11000, 'm²'),
(7, 2, 'Quản lý theo diện tích', 75.50, 7000, 'm²'),
(8, 3, 'Gửi xe máy', 2, 70000, 'xe'),
(8, 4, 'Gửi ô tô', 1, 1200000, 'xe'),
(9, 5, 'Dịch vụ theo diện tích', 90, 11000, 'm²'),
(10, 2, 'Quản lý theo diện tích', 90, 7000, 'm²'),
(11, 5, 'Dịch vụ theo diện tích', 45, 11000, 'm²'),
(12, 2, 'Quản lý theo diện tích', 45, 7000, 'm²'),
(13, 3, 'Gửi xe máy', 1, 70000, 'xe'),
(14, 5, 'Dịch vụ theo diện tích', 250, 11000, 'm²'),
(15, 2, 'Quản lý theo diện tích', 250, 7000, 'm²'),
(16, 4, 'Gửi ô tô', 1, 1200000, 'xe');

INSERT INTO utility_bills (id, apartment_id, period, utility_type, provider, amount, paid_amount, created_at) VALUES
(1, 1, '2026-12-01', 'ELECTRICITY', 'EVN', 640000, 640000, '2026-12-04'),
(2, 1, '2026-12-01', 'WATER', 'Hawacom', 180000, 80000, '2026-12-04'),
(3, 1, '2026-12-01', 'INTERNET', 'VNPT', 220000, 0, '2026-12-04'),
(4, 2, '2026-11-01', 'ELECTRICITY', 'EVN', 410000, 0, '2026-11-10'),
(5, 4, '2026-12-01', 'INTERNET', 'FPT', 200000, 200000, '2026-12-04'),
(6, 5, '2026-12-01', 'WATER', 'Hawacom', 320000, 0, '2026-12-04');

INSERT INTO donation_campaigns (id, name, purpose, organizer, start_date, end_date, status, created_by, created_at) VALUES
(1, 'Quỹ hỗ trợ mẫu', 'Minh họa khoản tự nguyện', 'BQT BlueMoon', '2026-11-01', '2026-11-28', 'CLOSED', 2, '2026-11-01'),
(2, 'Tết sẻ chia', 'Tặng quà các hộ khó khăn', 'BQT BlueMoon', '2026-12-01', '2027-01-31', 'ACTIVE', 6, '2026-12-01'),
(3, 'Tủ sách thiếu nhi', 'Mua sách cho phòng sinh hoạt chung', 'Chi đoàn', '2027-01-01', '2027-03-31', 'ACTIVE', 6, '2026-12-18');

INSERT INTO receipt_sequences (period, `last_value`) VALUES ('2026-11-01', 2), ('2026-12-01', 4);

INSERT INTO receipts (id, receipt_no, request_key, apartment_id, apartment_code_snapshot, payer_name,
    payment_method, payment_date, total_amount, cashier_id, cashier_name_snapshot, allow_public_disclosure) VALUES
(1, 'PT-202611-0001', '00000000-0000-4000-8000-000000000001', 1, 'P501', 'Cư dân mẫu A', 'CASH', '2026-11-15 02:30:00', 855000, 3, 'Thủ quỹ mẫu', TRUE),
(2, 'PT-202611-0002', '00000000-0000-4000-8000-000000000002', 1, 'P501', 'Cư dân mẫu A', 'BANK_TRANSFER', '2026-11-26 03:00:00', 200000, 3, 'Thủ quỹ mẫu', FALSE);

INSERT INTO receipt_items (receipt_id, apartment_id, source_kind, invoice_id, campaign_id, description, period, amount) VALUES
(1, 1, 'INVOICE', 1, NULL, 'Phí dịch vụ tháng 11/2026', '2026-11-01', 755000),
(1, 1, 'DONATION', NULL, 1, 'Ủng hộ quỹ hỗ trợ mẫu', '2026-11-01', 100000),
(2, 1, 'INVOICE', 2, NULL, 'Nộp một phần phí quản lý tháng 11/2026', '2026-11-01', 200000);

INSERT INTO receipts (id, receipt_no, request_key, apartment_id, apartment_code_snapshot, payer_name,
    payment_method, payment_date, total_amount, cashier_id, cashier_name_snapshot, allow_public_disclosure) VALUES
(3, 'PT-202612-0001', '00000000-0000-4000-8000-000000000003', 1, 'P501', 'Cư dân mẫu A', 'CASH', '2026-12-06 02:00:00', 1060000, 7, 'Hoàng Lan Anh', FALSE),
(4, 'PT-202612-0002', '00000000-0000-4000-8000-000000000004', 4, 'P602', 'Phạm Quốc Huy', 'BANK_TRANSFER', '2026-12-08 03:00:00', 1180000, 7, 'Hoàng Lan Anh', TRUE),
(5, 'PT-202612-0003', '00000000-0000-4000-8000-000000000005', 5, 'P3001', 'Đặng Thu Hà', 'BANK_TRANSFER', '2026-12-12 07:30:00', 1000000, 7, 'Hoàng Lan Anh', FALSE),
(6, 'PT-202612-0004', '00000000-0000-4000-8000-000000000006', 1, 'P501', 'Trần Thị Mai', 'CASH', '2026-12-18 08:15:00', 150000, 7, 'Hoàng Lan Anh', FALSE);

INSERT INTO receipt_items (receipt_id, apartment_id, source_kind, invoice_id, utility_bill_id, campaign_id, description, period, provider, amount) VALUES
(3, 1, 'INVOICE', 8, NULL, NULL, 'Phí gửi xe tháng 12/2026', '2026-12-01', NULL, 340000),
(3, 1, 'UTILITY', NULL, 1, NULL, 'Tiền điện', '2026-12-01', 'EVN', 640000),
(3, 1, 'UTILITY', NULL, 2, NULL, 'Tiền nước', '2026-12-01', 'Hawacom', 80000),
(4, 4, 'INVOICE', 11, NULL, NULL, 'Phí dịch vụ tháng 12/2026', '2026-12-01', NULL, 495000),
(4, 4, 'INVOICE', 12, NULL, NULL, 'Phí quản lý tháng 12/2026', '2026-12-01', NULL, 315000),
(4, 4, 'INVOICE', 13, NULL, NULL, 'Phí gửi xe tháng 12/2026', '2026-12-01', NULL, 70000),
(4, 4, 'UTILITY', NULL, 5, NULL, 'Tiền internet', '2026-12-01', 'FPT', 200000),
(4, 4, 'DONATION', NULL, NULL, 2, 'Tết sẻ chia', '2026-12-01', NULL, 100000),
(5, 5, 'INVOICE', 14, NULL, NULL, 'Phí dịch vụ tháng 12/2026', '2026-12-01', NULL, 1000000),
(6, 1, 'DONATION', NULL, NULL, 2, 'Tết sẻ chia', '2026-12-01', NULL, 150000);

COMMIT;
