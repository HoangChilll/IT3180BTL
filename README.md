# IT3180BTL
# Project bài tập lớn của môn Công Nghệ Phần mềm về quản lý chung cư

## Tài liệu thiết kế

- [Cơ sở dữ liệu và sơ đồ UML](docs/README.md) .

## Chạy bằng Docker

Cần Docker có Compose v2 (Docker Desktop hoặc Docker Engine kèm plugin `docker compose`). Tại thư mục gốc của repo:

```bash
cp .env.example .env    # tùy chọn: đổi mật khẩu, cổng
docker compose up -d --build
```

Lần đầu mất vài phút để tải image và build. Sau khi chạy:

| Thành phần | Địa chỉ | Ghi chú |
|---|---|---|
| Giao diện (`ui/`) | http://localhost:3000 | nginx phục vụ bản build và chuyển tiếp `/api/` sang backend |
| API | http://localhost:8081/api/v1 | Cũng gọi được qua giao diện tại http://localhost:3000/api/v1 |
| MySQL 8.4 | chỉ trong mạng Docker | Dữ liệu nằm trong volume `bluemoon_db-data` |

Thứ tự khởi động:

1. MySQL khởi động.
2. Backend chạy Flyway tạo bảng.
3. Dịch vụ `seed` nạp `docs/seed.sql` một lần vào DB còn trống. Các API ghi dữ liệu cần tài khoản ID 1–4 trong dữ liệu mẫu. Đặt `SEED_DEMO_DATA=false` để bỏ qua bước này.

Lệnh thường dùng:

```bash
docker compose ps                     # trạng thái, backend phải là "healthy"
docker compose logs -f backend        # xem log backend
docker compose up -d --build backend  # build lại backend sau khi sửa code
docker compose down                   # dừng, giữ dữ liệu
docker compose down -v                # dừng và xóa toàn bộ dữ liệu
```

Mặc định các cổng chỉ mở cho chính máy đang chạy Docker. Backend chưa có đăng nhập, nên chỉ đặt `BIND_ADDRESS=0.0.0.0` để mở cho máy khác khi đã có xác thực.

Test backend cần MySQL thật. Truyền `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` khi chạy `./mvnw test` trong `backend/`.
