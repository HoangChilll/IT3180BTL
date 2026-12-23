#!/bin/sh
# Chuẩn bị dữ liệu mẫu sau khi backend đã chạy Flyway tạo bảng. Chạy lại nhiều lần vẫn an toàn.
#   - Bảng users trống: nạp toàn bộ docs/seed.sql.
#   - Database mẫu tạo từ bản cũ (có demo.admin): chỉ thêm các tài khoản đăng nhập còn thiếu.
#   - Database khác, hoặc SEED_DEMO_DATA khác "true": không thay đổi gì.
set -eu

if [ "${SEED_DEMO_DATA:-true}" != "true" ]; then
    echo "Bỏ qua dữ liệu mẫu (SEED_DEMO_DATA=${SEED_DEMO_DATA})."
    exit 0
fi

db() {
    mysql -h "${DB_HOST:-db}" -u "$DB_USERNAME" --default-character-set=utf8mb4 -N -B bluemoon_design "$@"
}

if [ "$(db -e "SELECT COUNT(*) FROM users")" = "0" ]; then
    db < /seed/seed.sql
    echo "Đã nạp dữ liệu mẫu từ docs/seed.sql."
    exit 0
fi

if [ "$(db -e "SELECT COUNT(*) FROM users WHERE username = 'demo.admin'")" = "0" ]; then
    echo "Database đã có dữ liệu riêng, không thêm tài khoản mẫu."
    exit 0
fi

# Mật khẩu ban đầu lấy từ DEMO_ACCOUNT_PASSWORD của backend. Tài khoản đã có được giữ nguyên.
added=$(db <<'SQL'
INSERT INTO users (username, password_hash, full_name, role_code, status, created_at)
SELECT a.username, '!DISABLED_DEMO_ACCOUNT!', a.full_name, a.role_code, 'ACTIVE', UTC_TIMESTAMP()
FROM (
    SELECT 'admin.quan' AS username, 'Nguyễn Minh Quân' AS full_name, 'ADMIN' AS role_code
    UNION ALL SELECT 'kt.thuha', 'Trần Thị Thu Hà', 'ACCOUNTANT'
    UNION ALL SELECT 'tq.lananh', 'Hoàng Lan Anh', 'CASHIER'
    UNION ALL SELECT 'dc.hoangnam', 'Lê Hoàng Nam', 'RESIDENT_OFFICER'
) AS a
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.username = a.username);
SELECT ROW_COUNT();
SQL
)
echo "Database mẫu đã có dữ liệu, thêm $added tài khoản đăng nhập còn thiếu."
