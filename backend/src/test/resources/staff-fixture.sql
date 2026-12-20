INSERT INTO roles (code, name) VALUES ('ADMIN', 'Administrator'), ('CASHIER', 'Cashier');
INSERT INTO users (id, username, password_hash, full_name, role_code, status, email, phone, created_at) VALUES
(4, 'lan.ng', 'fixture', 'Lan Nguyen', 'ADMIN', 'ACTIVE', 'lan@example.test', '0900000004', '2020-01-01'),
(5, 'other', 'fixture', 'Another Person', 'ADMIN', 'ACTIVE', NULL, NULL, '2020-01-01'),
(6, 'lan.cash', 'fixture', 'Lan Cash', 'CASHIER', 'ACTIVE', NULL, NULL, '2020-01-01'),
(7, 'lan.old', 'fixture', 'Lan Old', 'ADMIN', 'LOCKED', NULL, NULL, '2020-01-01');
