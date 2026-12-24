# Deploy đầy đủ: cơ sở dữ liệu, backend và giao diện

Database là MySQL trên Railway, giao diện trên Vercel. Backend đặt ở đâu thì có hai phương án:

| | A. Backend trên Vercel | B. Backend trên Railway |
| --- | --- | --- |
| Khi không ai dùng 5 phút | Backend tắt; lần mở kế tiếp chờ khoảng 20–40 giây | Luôn bật, trừ gói Free |
| Trạng thái tính năng | Vercel chạy container đang ở bản Beta | Ổn định |
| Chi phí | Railway chỉ tính tiền MySQL | Railway tính tiền cả MySQL và backend |

Railway cho dùng thử 30 ngày với 5 USD, sau đó gói Free có 5 USD mỗi tháng, tối đa 0,5 GB RAM mỗi dịch vụ và cho dịch vụ ngủ khi rảnh ([chi tiết](https://docs.railway.com/pricing/free-plan)).

# Phương án A: backend trên Vercel

Tạo **hai project Vercel** từ cùng repo này: một cho `backend`, một cho `ui`.

## A1. Tạo MySQL

1. Vào [railway.com](https://railway.com), đăng nhập bằng GitHub, tạo project trống.
2. Bấm **+ New → Database → MySQL**. Nếu chọn được vùng thì chọn **Singapore**, cùng vùng với backend.
3. Mở dịch vụ `MySQL`, vào **Settings → Networking**, thêm **Public Access**. Ghi lại host và cổng công khai.
4. Trong tab **Variables**, ghi lại `MYSQLPASSWORD`. Tên đăng nhập là `root`, database là `railway`.

Backend ở ngoài Railway nên phải giữ Public Access. Mật khẩu này là lớp bảo vệ chính của database: không gửi qua chat, không commit.

## A2. Deploy backend

1. Vào [vercel.com/new](https://vercel.com/new), chọn repo này, đặt tên project, ví dụ `bluemoon-api`.
2. Đặt **Root Directory** là `backend`. Loại project (container) và vùng Singapore đã có trong `backend/vercel.json`.
3. Ở **Environment Variables**, dán khối sau vào ô tên biến đầu tiên rồi sửa phần trong dấu `<>`:

   ```
   SPRING_PROFILES_ACTIVE=cloud
   PORT=8080
   DB_URL=jdbc:mysql://<HOST>:<PORT>/railway?sslMode=REQUIRED
   DB_USERNAME=root
   DB_PASSWORD=<MYSQLPASSWORD>
   DEMO_ACCOUNT_PASSWORD=<mật khẩu tự đặt cho tài khoản mẫu>
   JAVA_OPTS=-XX:MaxRAMPercentage=75 -XX:TieredStopAtLevel=1 -XX:+UseSerialGC
   ```

   **Không dùng `BlueMoon2026`**, vì mật khẩu này công khai trong repo.
4. Bấm **Deploy**, rồi mở `https://<tên-miền-backend>/api/v1/health`. Thấy `{"status":"UP"}` là được; các bảng đã được tạo.

Profile `cloud` lưu phiên đăng nhập vào hai bảng `SPRING_SESSION*`, nên backend tắt hoặc chạy nhiều bản thì cán bộ vẫn còn đăng nhập. Hai bảng này chỉ được tạo khi bật profile, không thuộc lược đồ nghiệp vụ.

## A3. Nạp dữ liệu mẫu

Làm **một lần**, sau khi A2 xong. Tại thư mục gốc của repo, chạy bằng Bash hoặc Git Bash (cần Docker):

```bash
read -rs MYSQL_PWD && export MYSQL_PWD     # dán MYSQLPASSWORD rồi Enter
docker run --rm -i -e MYSQL_PWD mysql:8.4 \
  mysql -h <HOST> -P <PORT> -u root --default-character-set=utf8mb4 railway < docs/seed.sql
unset MYSQL_PWD
```

Không cần dữ liệu mẫu thì bỏ qua bước này: thêm `ADMIN_USERNAME`, `ADMIN_PASSWORD` vào biến của backend rồi Redeploy để tạo tài khoản quản trị đầu tiên.

## A4. Deploy giao diện

1. Vào [vercel.com/new](https://vercel.com/new), chọn lại repo này, đặt **Root Directory** là `ui`.
2. Thêm biến `BACKEND_URL` là `https://<tên-miền-backend>`, không kèm `/api/v1`.
3. Bấm **Deploy**, rồi làm theo mục [Kiểm tra](#kiểm-tra).

Trước buổi demo, mở trang trước vài phút để backend khởi động sẵn.

## Vì sao không dùng Supabase, TiDB

- **Supabase** là PostgreSQL. Lược đồ và mã xử lý lỗi của dự án viết cho MySQL.
- **TiDB Cloud** tương thích MySQL nhưng không chạy được dự án này: 37/138 test trượt trên TiDB 8.5.3, do khóa dòng `FOR UPDATE OF` và truy vấn con trong `JOIN ... ON`.

# Phương án B: backend trên Railway

## B1. Tạo MySQL

1. Vào [railway.com](https://railway.com), đăng nhập bằng GitHub và tạo project trống.
2. Bấm **+ New**, chọn **Database**, chọn **MySQL**. Giữ tên dịch vụ là `MySQL`.

## B2. Tạo backend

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

## B3. Nạp dữ liệu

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

## B4. Deploy giao diện

Làm như [A4](#a4-deploy-giao-diện), với `BACKEND_URL` là tên miền Railway của backend.

# Kiểm tra

- `https://<tên-miền-giao-diện>/api/v1/health` trả `{"status":"UP"}`: giao diện đã nối được với backend.
- Đăng nhập được, góc phải thanh trên cùng ghi **Dữ liệu máy chủ**.
- Tải lại trang ở `/billing/invoices` vẫn còn đăng nhập và không bị 404.

# Xử lý lỗi

| Hiện tượng | Cách xử lý |
| --- | --- |
| `Communications link failure` | Sai host hoặc cổng trong `DB_URL`. Với phương án B, tên trong `${{MySQL...}}` phải trùng tên dịch vụ |
| `Access denied` | Sai `DB_USERNAME` hoặc `DB_PASSWORD` |
| Đang dùng thì bị đưa về trang đăng nhập (Vercel) | Thiếu `SPRING_PROFILES_ACTIVE=cloud` |
| Backend khởi động nhưng không nhận request | Thiếu `PORT=8080` |
| Báo sai mật khẩu với tài khoản mẫu | Chưa nạp `docs/seed.sql`, hoặc chưa đặt `DEMO_ACCOUNT_PASSWORD` rồi deploy lại |
| Giao diện vẫn hiện dữ liệu mẫu | Đặt `BACKEND_URL` xong phải **Redeploy**; sau đó bấm **Dùng dữ liệu máy chủ** ở trang đăng nhập |
