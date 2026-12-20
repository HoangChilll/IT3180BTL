INSERT INTO apartments (id, code, floor, area, apartment_type, status, notes, created_at) VALUES
(1, 'P501', 5, 75.50, '2PN', 'OCCUPIED', 'Corner', '2020-01-01'),
(3, 'P601', 6, 60, '1PN', 'VACANT', NULL, '2020-01-01');
INSERT INTO residents (id, apartment_id, full_name, cccd, dob, gender, relationship, residency_status, phone, occupation, created_at) VALUES
(1, 1, 'An', '000000000001', '1990-01-01', 'MALE', 'HEAD', 'PERMANENT', '0900000001', 'Teacher', '2020-01-01'),
(2, 1, 'Binh', '000000000002', '1991-01-01', 'FEMALE', 'SPOUSE', 'PERMANENT', NULL, NULL, '2020-01-10');
INSERT INTO household_books (id, book_no, apartment_id, issued_on, created_by, created_at)
VALUES (1, 'BOOK-A', 1, '2020-01-01', 4, '2020-01-01');
INSERT INTO household_memberships (household_book_id, resident_id, relationship, from_date, recorded_by, created_at) VALUES
(1, 1, 'HEAD', '2020-01-01', 4, '2020-01-01'),
(1, 2, 'SPOUSE', '2020-01-10', 4, '2020-01-10');
INSERT INTO representative_history (apartment_id, resident_name, cccd, phone, effective_date, updated_by)
VALUES (1, 'An', '000000000001', '0900000001', '2020-01-01', 4);
INSERT INTO residency_events (id, resident_id, apartment_id, event_type, from_date, to_date, reason, recorded_by, created_at)
VALUES (1, 2, 1, 'ABSENT', '2020-02-02', '2020-02-05', 'Trip', 4, '2020-02-02');
