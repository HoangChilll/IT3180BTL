#!/bin/sh
# Bật đăng nhập HTTP Basic cho toàn bộ trang khi có BASIC_AUTH_USER và BASIC_AUTH_PASSWORD.
# Lớp bảo vệ bổ sung khi mở giao diện ra Internet (tunnel), bên ngoài đăng nhập của ứng dụng.
set -eu
mkdir -p /etc/nginx/snippets
if [ -n "${BASIC_AUTH_USER:-}" ] && [ -n "${BASIC_AUTH_PASSWORD:-}" ]; then
    printf '%s:%s\n' "$BASIC_AUTH_USER" "$(openssl passwd -apr1 "$BASIC_AUTH_PASSWORD")" > /etc/nginx/.htpasswd
    chmod 640 /etc/nginx/.htpasswd
    chown root:nginx /etc/nginx/.htpasswd
    printf 'auth_basic "BlueMoon";\nauth_basic_user_file /etc/nginx/.htpasswd;\n' > /etc/nginx/snippets/auth.conf
    echo "40-basic-auth: đã bật đăng nhập HTTP Basic cho tài khoản $BASIC_AUTH_USER"
else
    echo 'auth_basic off;' > /etc/nginx/snippets/auth.conf
fi
