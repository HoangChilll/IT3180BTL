-- Chỉ chạy một lần trên CSDL thử mới sau Flyway và docs/seed.sql.
-- Nạp theo lô, dừng khi có lỗi. Ngày và kỳ lấy theo giờ Việt Nam.
SET NAMES utf8mb4;
SET @today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
SET @period = DATE_FORMAT(@today, '%Y-%m-01');
START TRANSACTION;

INSERT INTO apartments (code, floor, area, apartment_type, status)
VALUES ('QA01', 9, 50, '2PN', 'OCCUPIED');
SET @apt = LAST_INSERT_ID();

INSERT INTO residents (apartment_id, full_name, cccd, dob, gender, relationship, residency_status)
VALUES (@apt, 'Cư dân QA', '000000099901', '1990-01-01', 'OTHER', 'HEAD', 'PERMANENT');
SET @resident = LAST_INSERT_ID();

INSERT INTO household_books (book_no, apartment_id, issued_on, created_by)
VALUES ('SH-QA01', @apt, @today, 8);
SET @book = LAST_INSERT_ID();
INSERT INTO household_memberships (household_book_id, resident_id, relationship, from_date, recorded_by)
VALUES (@book, @resident, 'HEAD', @today, 8);

INSERT INTO fee_invoices (apartment_id, period, fee_type, title, area_snapshot, amount, generated_by)
VALUES (@apt, @period, 'PARKING', 'Phí gửi xe QA01', 50, 100000, 6);
SET @invoice = LAST_INSERT_ID();
INSERT INTO fee_invoice_lines (invoice_id, rate_id, description, quantity, unit_price, unit_label)
VALUES (@invoice, 3, 'Gửi xe thử nghiệm QA01', 1, 100000, 'xe');
COMMIT;
