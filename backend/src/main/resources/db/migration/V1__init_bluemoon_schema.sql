CREATE TABLE roles (
    code varchar(32) PRIMARY KEY,
    name varchar(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE users (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    username varchar(50) NOT NULL,
    password_hash varchar(255) NOT NULL,
    full_name varchar(100) NOT NULL,
    role_code varchar(32) NOT NULL,
    status varchar(10) NOT NULL DEFAULT 'ACTIVE',
    failed_attempts smallint NOT NULL DEFAULT 0,
    locked_until datetime,
    locked_reason varchar(255),
    email varchar(254),
    phone varchar(20),
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at datetime,
    UNIQUE KEY uq_users_username (username),
    CHECK (char_length(trim(username))>=3),
    CONSTRAINT fk_users_role FOREIGN KEY (role_code) REFERENCES roles(code),
    CHECK (status IN ('ACTIVE', 'LOCKED')),
    CHECK (failed_attempts BETWEEN 0 AND 5)
) ENGINE=InnoDB;

CREATE TABLE apartments (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    code varchar(20) NOT NULL,
    floor smallint NOT NULL,
    area decimal(7,2) NOT NULL,
    apartment_type varchar(16) NOT NULL,
    status varchar(12) NOT NULL DEFAULT 'VACANT',
    notes varchar(500),
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_apartments_code (code),
    CHECK (trim(code)<>''),
    CHECK (floor BETWEEN 1 AND 30),
    CHECK (area BETWEEN 30 AND 250),
    CHECK (apartment_type IN ('1PN', '2PN', '3PN', 'Penthouse')),
    CHECK (status IN ('OCCUPIED', 'VACANT'))
) ENGINE=InnoDB;

CREATE INDEX ix_apartments_floor_type ON apartments (floor, apartment_type);

CREATE TABLE residents (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    apartment_id bigint NOT NULL,
    full_name varchar(100) NOT NULL,
    cccd char(12) NOT NULL UNIQUE,
    dob date NOT NULL,
    gender varchar(10) NOT NULL,
    relationship varchar(10) NOT NULL,
    phone varchar(20),
    occupation varchar(100),
    residency_status varchar(12) NOT NULL,
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_residents_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CHECK (trim(full_name)<>''),
    CHECK (REGEXP_LIKE(cccd, '^[0-9]{12}$', 'c')),
    CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    CHECK (relationship IN ('HEAD', 'SPOUSE', 'CHILD', 'PARENT', 'OTHER')),
    CHECK (residency_status IN ('PERMANENT', 'TEMPORARY', 'ABSENT', 'MOVED_OUT'))
) ENGINE=InnoDB;

CREATE INDEX ix_residents_apartment ON residents (apartment_id);

CREATE TABLE household_books (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    book_no varchar(40) NOT NULL,
    apartment_id bigint NOT NULL,
    issued_on date NOT NULL,
    closed_on date,
    source_book_id bigint,
    created_by bigint NOT NULL,
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active_apartment_id bigint GENERATED ALWAYS AS (CASE WHEN closed_on IS NULL THEN apartment_id END) STORED,
    UNIQUE KEY uq_books_number (book_no),
    CHECK (trim(book_no)<>''),
    CONSTRAINT fk_books_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CONSTRAINT chk_books_closed_date CHECK (closed_on>issued_on),
    CONSTRAINT fk_books_source FOREIGN KEY (source_book_id) REFERENCES household_books(id),
    CONSTRAINT fk_books_creator FOREIGN KEY (created_by) REFERENCES users(id),
    UNIQUE KEY uq_books_active_apartment (active_apartment_id)
) ENGINE=InnoDB;

CREATE INDEX ix_books_apartment_date ON household_books (apartment_id, issued_on);

CREATE TABLE household_memberships (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    household_book_id bigint NOT NULL,
    resident_id bigint NOT NULL,
    relationship varchar(10) NOT NULL,
    from_date date NOT NULL,
    to_date date,
    recorded_by bigint NOT NULL,
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active_resident_id bigint GENERATED ALWAYS AS (CASE WHEN to_date IS NULL THEN resident_id END) STORED,
    active_head_book_id bigint GENERATED ALWAYS AS (CASE WHEN to_date IS NULL AND relationship = 'HEAD' THEN household_book_id END) STORED,
    CONSTRAINT uq_memberships_resident_date UNIQUE (resident_id, from_date),
    CONSTRAINT fk_memberships_book FOREIGN KEY (household_book_id) REFERENCES household_books(id),
    CONSTRAINT fk_memberships_resident FOREIGN KEY (resident_id) REFERENCES residents(id),
    CHECK (relationship IN ('HEAD', 'SPOUSE', 'CHILD', 'PARENT', 'OTHER')),
    CONSTRAINT chk_memberships_date CHECK (to_date>from_date),
    CONSTRAINT fk_memberships_recorder FOREIGN KEY (recorded_by) REFERENCES users(id),
    UNIQUE KEY uq_memberships_active_resident (active_resident_id),
    UNIQUE KEY uq_memberships_active_head (active_head_book_id)
) ENGINE=InnoDB;

CREATE INDEX ix_members_book_date ON household_memberships (household_book_id, from_date);

CREATE TABLE representative_history (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    apartment_id bigint NOT NULL,
    resident_name varchar(100) NOT NULL,
    cccd char(12) NOT NULL,
    phone varchar(20) NOT NULL,
    effective_date date NOT NULL,
    end_date date,
    note varchar(255),
    updated_by bigint NOT NULL,
    active_apartment_id bigint GENERATED ALWAYS AS (CASE WHEN end_date IS NULL THEN apartment_id END) STORED,
    CONSTRAINT fk_representative_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CHECK (REGEXP_LIKE(cccd, '^[0-9]{12}$', 'c')),
    CONSTRAINT chk_representative_date CHECK (end_date>effective_date),
    CONSTRAINT fk_representative_updater FOREIGN KEY (updated_by) REFERENCES users(id),
    UNIQUE KEY uq_representative_active_apartment (active_apartment_id)
) ENGINE=InnoDB;

CREATE INDEX ix_rep_apartment_date ON representative_history (apartment_id, effective_date);

CREATE TABLE residency_events (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    resident_id bigint NOT NULL,
    apartment_id bigint NOT NULL,
    destination_apartment_id bigint,
    event_type varchar(10) NOT NULL,
    from_date date NOT NULL,
    to_date date,
    reason varchar(500) NOT NULL,
    recorded_by bigint NOT NULL,
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_events_move_date CHECK (event_type <> 'MOVE' OR to_date IS NULL),
    CONSTRAINT chk_events_destination CHECK (destination_apartment_id IS NULL OR (event_type = 'MOVE' AND destination_apartment_id <> apartment_id)),
    CONSTRAINT fk_events_resident FOREIGN KEY (resident_id) REFERENCES residents(id),
    CONSTRAINT fk_events_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CONSTRAINT fk_events_destination FOREIGN KEY (destination_apartment_id) REFERENCES apartments(id),
    CHECK (event_type IN ('TEMPORARY', 'ABSENT', 'MOVE')),
    CONSTRAINT chk_events_date CHECK (to_date>=from_date),
    CONSTRAINT fk_events_recorder FOREIGN KEY (recorded_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE INDEX ix_events_resident_date ON residency_events (resident_id, from_date);
CREATE INDEX ix_events_type_date ON residency_events (event_type, from_date);

CREATE TABLE fee_rates (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    category varchar(12) NOT NULL,
    unit_price decimal(15,2) NOT NULL,
    effective_date date NOT NULL,
    decision_no varchar(100) NOT NULL,
    note varchar(255),
    updated_by bigint NOT NULL,
    updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_rates_category_date UNIQUE (category, effective_date),
    CONSTRAINT chk_rates_price CHECK ((category = 'SERVICE' AND unit_price BETWEEN 2500 AND 16500) OR (category = 'MANAGEMENT' AND unit_price >= 7000) OR (category IN ('MOTORBIKE', 'CAR') AND unit_price > 0)),
    CONSTRAINT fk_rates_updater FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE fee_invoices (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    apartment_id bigint NOT NULL,
    period date NOT NULL,
    fee_type varchar(12) NOT NULL,
    title varchar(255) NOT NULL,
    area_snapshot decimal(7,2) NOT NULL,
    amount decimal(15,0) NOT NULL,
    paid_amount decimal(15,0) NOT NULL DEFAULT 0,
    status varchar(7) GENERATED ALWAYS AS (CASE WHEN paid_amount = 0 THEN 'UNPAID' WHEN paid_amount < amount THEN 'PARTIAL' ELSE 'PAID' END) STORED,
    generated_by bigint NOT NULL,
    generated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_invoices_apartment_period_type UNIQUE (apartment_id, period, fee_type),
    CONSTRAINT uq_invoices_id_apartment UNIQUE (id, apartment_id),
    CONSTRAINT fk_invoices_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CHECK (DAY(period) = 1),
    CHECK (fee_type IN ('SERVICE', 'MANAGEMENT', 'PARKING')),
    CHECK (area_snapshot BETWEEN 30 AND 250),
    CHECK (amount>0),
    CHECK (paid_amount BETWEEN 0 AND amount),
    CONSTRAINT fk_invoices_generator FOREIGN KEY (generated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE INDEX ix_invoices_period_status ON fee_invoices (period, status);

CREATE TABLE fee_invoice_lines (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    invoice_id bigint NOT NULL,
    rate_id bigint NOT NULL,
    description varchar(255) NOT NULL,
    quantity decimal(10,2) NOT NULL,
    unit_price decimal(15,2) NOT NULL,
    unit_label varchar(20) NOT NULL,
    amount decimal(15,0) GENERATED ALWAYS AS (round(quantity * unit_price, 0)) STORED,
    CONSTRAINT uq_invoice_lines_rate UNIQUE (invoice_id, rate_id),
    CONSTRAINT fk_invoice_lines_invoice FOREIGN KEY (invoice_id) REFERENCES fee_invoices(id),
    CONSTRAINT fk_invoice_lines_rate FOREIGN KEY (rate_id) REFERENCES fee_rates(id),
    CHECK (quantity>0),
    CHECK (unit_price>0)
) ENGINE=InnoDB;

CREATE TABLE donation_campaigns (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    name varchar(255) NOT NULL,
    purpose varchar(500) NOT NULL,
    organizer varchar(255) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    status varchar(10) NOT NULL DEFAULT 'ACTIVE',
    created_by bigint NOT NULL,
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_date>=start_date),
    CHECK (status IN ('ACTIVE', 'CLOSED')),
    CONSTRAINT fk_campaigns_creator FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE vehicles (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    apartment_id bigint NOT NULL,
    vehicle_type varchar(10) NOT NULL,
    license_plate varchar(20) NOT NULL,
    brand_model varchar(100),
    owner_name varchar(100) NOT NULL,
    registered_date date NOT NULL,
    end_date date,
    status varchar(10) NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT fk_vehicles_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CHECK (vehicle_type IN ('MOTORBIKE', 'CAR')),
    UNIQUE KEY uq_vehicles_plate (license_plate),
    CHECK (end_date>=registered_date),
    CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB;

CREATE INDEX ix_vehicles_apartment ON vehicles (apartment_id, registered_date);

CREATE TABLE utility_bills (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    apartment_id bigint NOT NULL,
    period date NOT NULL,
    utility_type varchar(12) NOT NULL,
    provider varchar(100) NOT NULL,
    amount decimal(15,0) NOT NULL,
    paid_amount decimal(15,0) NOT NULL DEFAULT 0,
    status varchar(7) GENERATED ALWAYS AS (CASE WHEN paid_amount = 0 THEN 'UNPAID' WHEN paid_amount < amount THEN 'PARTIAL' ELSE 'PAID' END) STORED,
    note varchar(255),
    created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_utility_id_apartment UNIQUE (id, apartment_id),
    CONSTRAINT uq_utility_period UNIQUE (apartment_id, period, utility_type, provider),
    CONSTRAINT fk_utility_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CHECK (DAY(period) = 1),
    CHECK (utility_type IN ('ELECTRICITY', 'WATER', 'INTERNET')),
    CHECK (amount>0),
    CHECK (paid_amount BETWEEN 0 AND amount)
) ENGINE=InnoDB;

CREATE TABLE receipt_sequences (
    period date PRIMARY KEY,
    `last_value` smallint NOT NULL DEFAULT 0,
    CHECK (DAY(period) = 1),
    CHECK (`last_value` BETWEEN 0 AND 9999)
) ENGINE=InnoDB;

CREATE TABLE receipts (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    receipt_no varchar(40) NOT NULL UNIQUE,
    request_key char(36) NOT NULL UNIQUE,
    apartment_id bigint NOT NULL,
    apartment_code_snapshot varchar(20) NOT NULL,
    payer_name varchar(100) NOT NULL,
    payment_method varchar(16) NOT NULL,
    payment_date datetime NOT NULL,
    total_amount decimal(15,0) NOT NULL,
    cashier_id bigint NOT NULL,
    cashier_name_snapshot varchar(100) NOT NULL,
    note varchar(255),
    allow_public_disclosure boolean NOT NULL DEFAULT false,
    CONSTRAINT uq_receipts_id_apartment UNIQUE (id, apartment_id),
    CONSTRAINT chk_receipt_no CHECK (REGEXP_LIKE(receipt_no, '^PT-[1-9][0-9]{3}(0[1-9]|1[0-2])-[0-9]{4}$', 'c') AND right(receipt_no, 4) <> '0000'),
    CONSTRAINT chk_request_key CHECK (REGEXP_LIKE(request_key, '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$', 'c')),
    CONSTRAINT fk_receipts_apartment FOREIGN KEY (apartment_id) REFERENCES apartments(id),
    CHECK (payment_method IN ('CASH', 'BANK_TRANSFER')),
    CHECK (total_amount>0),
    CONSTRAINT fk_receipts_cashier FOREIGN KEY (cashier_id) REFERENCES users(id),
    CHECK (allow_public_disclosure IN (0, 1))
) ENGINE=InnoDB;

CREATE INDEX ix_receipts_apartment_date ON receipts (apartment_id, payment_date);
CREATE INDEX ix_receipts_date ON receipts (payment_date);

CREATE TABLE receipt_items (
    id bigint AUTO_INCREMENT PRIMARY KEY,
    receipt_id bigint NOT NULL,
    apartment_id bigint NOT NULL,
    source_kind varchar(10) NOT NULL,
    invoice_id bigint,
    utility_bill_id bigint,
    campaign_id bigint,
    description varchar(255) NOT NULL,
    period date,
    provider varchar(100),
    amount decimal(15,0) NOT NULL,
    CONSTRAINT uq_items_receipt_invoice UNIQUE (receipt_id, invoice_id),
    CONSTRAINT uq_items_receipt_utility UNIQUE (receipt_id, utility_bill_id),
    CONSTRAINT uq_items_receipt_campaign UNIQUE (receipt_id, campaign_id),
    CONSTRAINT fk_items_receipt FOREIGN KEY (receipt_id, apartment_id) REFERENCES receipts(id, apartment_id),
    CONSTRAINT fk_items_invoice FOREIGN KEY (invoice_id, apartment_id) REFERENCES fee_invoices(id, apartment_id),
    CONSTRAINT fk_items_utility FOREIGN KEY (utility_bill_id, apartment_id) REFERENCES utility_bills(id, apartment_id),
    CONSTRAINT chk_items_source_kind CHECK ((source_kind = 'INVOICE' AND invoice_id IS NOT NULL AND utility_bill_id IS NULL AND campaign_id IS NULL) OR (source_kind = 'UTILITY' AND invoice_id IS NULL AND utility_bill_id IS NOT NULL AND campaign_id IS NULL) OR (source_kind = 'DONATION' AND invoice_id IS NULL AND utility_bill_id IS NULL AND campaign_id IS NOT NULL)),
    CONSTRAINT fk_items_campaign FOREIGN KEY (campaign_id) REFERENCES donation_campaigns(id),
    CHECK (DAY(period) = 1),
    CHECK (amount>0)
) ENGINE=InnoDB;

CREATE INDEX ix_items_invoice ON receipt_items (invoice_id);
CREATE INDEX ix_items_utility ON receipt_items (utility_bill_id);
CREATE INDEX ix_items_campaign ON receipt_items (campaign_id);
