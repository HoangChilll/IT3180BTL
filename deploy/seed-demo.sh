#!/bin/sh
# Nạp docs/seed.sql một lần, sau khi backend đã chạy Flyway tạo bảng.
# Bỏ qua nếu SEED_DEMO_DATA khác "true" hoặc bảng users đã có dữ liệu, nên chạy lại nhiều lần vẫn an toàn.
set -eu

if [ "${SEED_DEMO_DATA:-true}" != "true" ]; then
    echo "Bỏ qua dữ liệu mẫu (SEED_DEMO_DATA=${SEED_DEMO_DATA})."
    exit 0
fi

count=$(mysql -h db -u "$DB_USERNAME" -N -B -e "SELECT COUNT(*) FROM users" bluemoon_design)
if [ "$count" != "0" ]; then
    echo "Bảng users đã có $count tài khoản, không nạp lại dữ liệu mẫu."
    exit 0
fi

mysql -h db -u "$DB_USERNAME" --default-character-set=utf8mb4 bluemoon_design < /seed/seed.sql
echo "Đã nạp dữ liệu mẫu từ docs/seed.sql."
