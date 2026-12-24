# Deploy đầy đủ: cơ sở dữ liệu, backend và giao diện

| Phần | Nơi chạy | Vì sao |
| --- | --- | --- |
| MySQL | Railway | Có sẵn dịch vụ MySQL, nối với backend qua mạng riêng |
| Backend Spring Boot | Railway | Build thẳng từ `backend/Dockerfile`, có HTTPS |
| Giao diện | Vercel | Cấu hình có sẵn ở `ui/vercel.ts`, chuyển tiếp `/api` sang backend |

Làm theo đúng thứ tự: MySQL, backend, dữ liệu, giao diện.

**Chi phí** (tháng 12/2026, xem [bảng giá](https://docs.railway.com/pricing/plans)): tài khoản mới được dùng thử 30 ngày với 5 USD. MySQL và backend dùng tổng cộng khoảng 0,8–1 GB RAM, nên 5 USD đủ chạy liên tục khoảng hai tuần. Gói Free sau đó giới hạn 0,5 GB RAM mỗi dịch vụ và cho dịch vụ ngủ khi rảnh. Backend ngủ là mất phiên, mọi người phải đăng nhập lại; muốn chạy lâu dài nên dùng gói Hobby.

## 1. Tạo MySQL

1. Vào [railway.com](https://railway.com), đăng nhập bằng GitHub và tạo project trống.
2. Bấm **+ New**, chọn **Database**, chọn **MySQL**. Giữ tên dịch vụ là `MySQL`.

## 2. Tạo backend

1. Bấm **+ New**, chọn tạo dịch vụ trống (**Empty Service**), đặt tên `backend`.
2. Trong **Variables**, thêm:

   | Biến | Giá trị |
   | --- | --- |
   | `DB_URL` | `jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}` |
   | `DB_USERNAME` | `${{MySQL.MYSQLUSER}}` |
   | `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
   | `DEMO_ACCOUNT_PASSWORD` | Mật khẩu tự đặt cho tài khoản mẫu. **Không dùng `BlueMoon2026`**, vì mật khẩu này công khai trong repo |
   | `SESSION_COOKIE_SECURE` | `true` |
   | `PORT` | `8080` |

3. Trong **Settings**, đặt **Root Directory** là `/backend`, rồi nối dịch vụ với repo này, nhánh `main`.
4. Đặt **Healthcheck Path** là `/api/v1/health`, giữ số bản chạy (replica) là 1, rồi bấm **Deploy**.
5. Khi deploy xong, vào **Settings → Networking**, bấm **Generate Domain** với cổng `8080`.
6. Mở `https://<tên-miền-backend>/api/v1/health`. Thấy `{"status":"UP"}` là được. Lúc này Flyway đã tạo xong các bảng.

## 3. Nạp dữ liệu

Chọn **một** trong hai cách.

**Cách A: dữ liệu mẫu**, hợp để demo. Chỉ nạp một lần, vào database còn trống.

1. Ở dịch vụ `MySQL`, vào **Settings → Networking**, thêm **Public Access**. Railway cho một địa chỉ và cổng công khai.
2. Tại thư mục gốc của repo, chạy bằng Bash hoặc Git Bash (cần Docker). Thay `<host>`, `<port>`; mật khẩu là `MYSQLPASSWORD` trong tab Variables:

   ```bash
   read -rs MYSQL_PWD && export MYSQL_PWD     # dán mật khẩu rồi Enter
   docker run --rm -i -e MYSQL_PWD mysql:8.4 \
     mysql -h <host> -P <port> -u root --default-character-set=utf8mb4 railway < docs/seed.sql
   unset MYSQL_PWD
   ```

3. **Gỡ Public Access** ngay sau khi nạp xong.

Đăng nhập bằng `admin.quan`, `kt.thuha`, `tq.lananh` hoặc `dc.hoangnam`, mật khẩu là `DEMO_ACCOUNT_PASSWORD`.

**Cách B: hệ thống trống**, hợp để dùng thật. Thêm `ADMIN_USERNAME` và `ADMIN_PASSWORD` vào biến của backend rồi deploy lại. Backend tự tạo tài khoản quản trị đầu tiên.

## 4. Deploy giao diện

1. Vào [vercel.com/new](https://vercel.com/new) và chọn repo này.
2. Đặt **Root Directory** là `ui`.
3. Thêm biến `BACKEND_URL` là `https://<tên-miền-backend>`, không kèm `/api/v1`.
4. Bấm **Deploy**.

## 5. Kiểm tra

- `https://<tên-miền-vercel>/api/v1/health` trả `{"status":"UP"}`: giao diện đã nối được với backend.
- Đăng nhập được, góc phải thanh trên cùng ghi **Dữ liệu máy chủ**.
- Tải lại trang ở `/billing/invoices` vẫn còn đăng nhập và không bị 404.

## Xử lý lỗi

| Hiện tượng | Cách xử lý |
| --- | --- |
| Backend báo `Communications link failure` | Tên dịch vụ trong `${{MySQL...}}` chưa khớp tên dịch vụ MySQL |
| Backend báo `Access denied` | Kiểm tra `DB_USERNAME`, `DB_PASSWORD` |
| Healthcheck thất bại dù log báo đã khởi động | Thiếu biến `PORT=8080` |
| Backend bị dừng vì hết bộ nhớ | Gói đang dùng chỉ có 0,5 GB RAM; nâng gói |
| Báo sai mật khẩu với tài khoản mẫu | Chưa nạp `docs/seed.sql`, hoặc chưa đặt `DEMO_ACCOUNT_PASSWORD` rồi deploy lại |
| Giao diện vẫn hiện dữ liệu mẫu | Đặt `BACKEND_URL` xong phải **Redeploy**; sau đó bấm **Dùng dữ liệu máy chủ** ở trang đăng nhập |

Backend đã được chạy thử với MySQL 8.4 và 9.7. Flyway có thể cảnh báo MySQL 9.7 mới hơn bản nó đã kiểm chứng; cảnh báo này không chặn khởi động.
