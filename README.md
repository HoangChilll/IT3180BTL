# BlueMoon · Hệ thống quản lý chung cư

![Java 21](https://img.shields.io/badge/Java-21-007396?logo=openjdk&logoColor=white)
![Spring Boot 4.2](https://img.shields.io/badge/Spring%20Boot-4.2-6DB33F?logo=springboot&logoColor=white)
![MySQL 8.4](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Bài tập lớn học phần **IT3180 · Nhập môn Công nghệ phần mềm**, nhóm 27.

BlueMoon hỗ trợ ban quản trị chung cư quản lý căn hộ, sổ hộ và nhân khẩu, lập hóa đơn phí hằng tháng, thu tiền, in phiếu thu và lập báo cáo công nợ.

## Mục lục

- [Tính năng](#tính-năng)
- [Kiến trúc và công nghệ](#kiến-trúc-và-công-nghệ)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Chạy nhanh bằng Docker](#chạy-nhanh-bằng-docker)
- [Chạy để phát triển](#chạy-để-phát-triển)
- [Cấu hình](#cấu-hình)
- [API](#api)
- [Kiểm thử](#kiểm-thử)
- [Tài liệu thiết kế](#tài-liệu-thiết-kế)
- [Quy trình làm việc nhóm](#quy-trình-làm-việc-nhóm)
- [Hạn chế hiện tại](#hạn-chế-hiện-tại)
- [Nhóm thực hiện](#nhóm-thực-hiện)

## Tính năng

| Phân hệ | Chức năng chính |
| --- | --- |
| **Cán bộ, căn hộ và dân cư** | <ul><li>Quản lý tài khoản cán bộ và vai trò; khóa và mở khóa tài khoản.</li><li>Quản lý căn hộ, sổ hộ và người đại diện theo từng thời kỳ.</li><li>Tách sổ hộ, thêm nhân khẩu.</li><li>Ghi nhận tạm trú, tạm vắng và in phiếu khai báo PDF.</li><li>Xuất danh sách nhân khẩu tại một ngày chốt ra Excel.</li></ul> |
| **Phí, đóng góp và hóa đơn** | <ul><li>Cấu hình đơn giá theo ngày hiệu lực.</li><li>Lập hóa đơn phí hằng tháng cho toàn bộ căn hộ; lập lại không tạo trùng.</li><li>Quản lý đợt đóng góp và bảng kê phí theo căn.</li><li>Giai đoạn 2: quản lý xe gửi và hóa đơn thu hộ điện, nước, Internet.</li></ul> |
| **Thu tiền và báo cáo** | <ul><li>Tra công nợ theo căn hộ.</li><li>Lập phiếu thu cho nhiều khoản; gửi lại cùng một yêu cầu không tạo phiếu trùng.</li><li>In phiếu thu PDF.</li><li>Báo cáo thu tiền theo tháng hoặc quý, công nợ từng căn và danh sách đóng góp, xuất PDF hoặc Excel.</li></ul> |

## Kiến trúc và công nghệ

![Kiến trúc phân tầng](docs/01-kien-truc.svg)

| Thành phần | Công nghệ |
| --- | --- |
| Backend | <ul><li>Java 21, Spring Boot 4.2 (Spring Web MVC, Spring Data JPA, Bean Validation).</li><li>Hibernate 7 ở chế độ `validate`: chỉ kiểm tra ánh xạ, không tự sửa bảng.</li></ul> |
| Cơ sở dữ liệu | <ul><li>MySQL 8.4, `utf8mb4`.</li><li>Flyway quản lý migration; 17 bảng nghiệp vụ.</li></ul> |
| Xuất file | OpenPDF với font Liberation nhúng Unicode cho PDF tiếng Việt; Apache POI cho Excel |
| Giao diện | React 18, TypeScript, Vite, Tailwind CSS, Recharts |
| Triển khai | Docker Compose: MySQL, backend, nginx phục vụ giao diện và chuyển tiếp `/api/` |

Backend chia theo tầng: **Controller → Service → Repository → Entity**. Mỗi phân hệ có controller và service riêng, chỉ dùng chung các entity và repository.

## Cấu trúc thư mục

```text
IT3180BTL/
├── backend/                      Spring Boot API
│   ├── src/main/java/congnghephanmem/backend/
│   │   ├── controller/           REST controller theo phân hệ
│   │   ├── service/              Nghiệp vụ, xuất PDF/Excel
│   │   ├── repository/           Spring Data JPA
│   │   ├── entity/               Ánh xạ bảng (không sửa tùy tiện, xem bên dưới)
│   │   ├── dto/                  Dữ liệu gửi và nhận của API
│   │   ├── exception/            Xử lý lỗi, trả JSON {code, message}
│   │   └── util/                 Quy ước thời gian chung
│   ├── src/main/resources/db/migration/   Migration Flyway
│   ├── docs/                     Tài liệu API phân hệ dân cư, mô tả CSDL
│   └── Dockerfile
├── ui/                           Giao diện React (Vite) và cấu hình nginx
├── docs/                         Sơ đồ UML, ERD, từ điển dữ liệu, dữ liệu mẫu
├── deploy/seed-demo.sh           Nạp dữ liệu mẫu khi chạy bằng Docker
├── docker-compose.yml
└── .env.example
```

## Chạy nhanh bằng Docker

Cần Docker Desktop, hoặc Docker Engine có plugin `docker compose`. Tại thư mục gốc của repo:

```bash
cp .env.example .env          # không bắt buộc: đổi mật khẩu, cổng
docker compose up -d --build
```

Lần đầu mất vài phút để tải image và build. Khi `docker compose ps` báo backend là `healthy`:

| Thành phần | Địa chỉ | Ghi chú |
| --- | --- | --- |
| Giao diện | http://localhost:3000 | nginx phục vụ bản build và chuyển tiếp `/api/` sang backend |
| API | http://localhost:8081/api/v1 | Cũng gọi được qua giao diện tại http://localhost:3000/api/v1 |
| MySQL 8.4 | chỉ trong mạng Docker | Dữ liệu nằm trong volume `bluemoon_db-data` |

Khi khởi động lần đầu:

1. MySQL khởi động.
2. Backend chạy Flyway để tạo bảng.
3. Dịch vụ `seed` nạp [`docs/seed.sql`](docs/seed.sql) vào DB còn trống. Bước này chỉ chạy một lần, các lần khởi động sau sẽ bỏ qua.

Thử nhanh:

```bash
curl http://localhost:8081/api/v1/apartments
curl -o phieu-thu.pdf http://localhost:8081/api/v1/receipts/1/pdf
```

Lệnh thường dùng:

```bash
docker compose ps                     # trạng thái các dịch vụ
docker compose logs -f backend        # xem log backend
docker compose up -d --build backend  # build lại backend sau khi sửa code
docker compose down                   # dừng, giữ dữ liệu
docker compose down -v                # dừng và xóa toàn bộ dữ liệu
```

## Chạy để phát triển

### Backend

Yêu cầu JDK 21 và MySQL 8.4. Tạo cơ sở dữ liệu trống:

```sql
CREATE DATABASE bluemoon_design CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

Từ thư mục `backend/`, khai báo tài khoản MySQL có quyền tạo bảng rồi chạy:

```bash
export DB_USERNAME=root DB_PASSWORD=matkhau
./mvnw spring-boot:run           # Windows: .\mvnw.cmd spring-boot:run
```

Backend chạy ở http://localhost:8080. Flyway tự tạo bảng ở lần chạy đầu. Để có dữ liệu mẫu, chạy `SOURCE docs/seed.sql;` trong MySQL sau khi bảng đã được tạo.

### Giao diện

Yêu cầu Node.js 20 trở lên. Từ thư mục `ui/`:

```bash
npm install
npm run dev                      # http://localhost:5173
```

Giao diện có hai nguồn dữ liệu, chuyển bằng nút **Mock Data / Live API** trên thanh trên cùng hoặc ở trang đăng nhập:

- **Mock:** dữ liệu giả trong trình duyệt, không cần backend. Mặc định khi chạy `npm run dev` (`VITE_USE_MOCK=true`).
- **Live API:** gọi backend qua `/api/v1`. Vite chuyển tiếp `/api` sang `http://localhost:8080`. Bản Docker mặc định dùng chế độ này.

## Cấu hình

### Backend

| Biến môi trường | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/bluemoon_design` | Địa chỉ JDBC của MySQL |
| `DB_USERNAME`, `DB_PASSWORD` | không có | Tài khoản MySQL, bắt buộc |
| `RESIDENCY_AUDIT_USER_ID` | `4` | ID cán bộ được ghi là người thao tác ở phân hệ dân cư |

### Docker Compose (file `.env`, xem [`.env.example`](.env.example))

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `MYSQL_ROOT_PASSWORD`, `DB_USERNAME`, `DB_PASSWORD` | `bluemoon-root`, `bluemoon`, `bluemoon` | Tài khoản MySQL. Đổi trước khi chạy trên máy chủ |
| `UI_PORT`, `API_PORT` | `3000`, `8081` | Cổng trên máy chạy Docker |
| `BIND_ADDRESS` | `127.0.0.1` | `0.0.0.0` để máy khác trong mạng truy cập được |
| `SEED_DEMO_DATA` | `true` | Nạp dữ liệu mẫu vào DB trống |
| `UI_USE_MOCK` | `false` | `true` để bản build giao diện mặc định dùng dữ liệu giả |
| `BASIC_AUTH_USER`, `BASIC_AUTH_PASSWORD` | trống | Đặt cả hai để bắt đăng nhập HTTP Basic cho toàn bộ trang và API qua nginx |

> [!WARNING]
> Backend chưa có đăng nhập. Khi mở ra ngoài máy (`BIND_ADDRESS=0.0.0.0`, tunnel, máy chủ công khai), luôn đặt `BASIC_AUTH_USER` và `BASIC_AUTH_PASSWORD`.

### Chia sẻ tạm qua tunnel

Dùng [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/) để có địa chỉ HTTPS công khai mà không cần mở cổng:

```bash
# 1. Đặt BASIC_AUTH_USER và BASIC_AUTH_PASSWORD trong .env, rồi khởi động lại giao diện
docker compose up -d ui

# 2. Mở tunnel tới cổng giao diện (UI_PORT)
cloudflared tunnel --url http://localhost:3000
```

Lệnh in ra địa chỉ dạng `https://<tên-ngẫu-nhiên>.trycloudflare.com`. Địa chỉ đổi mỗi lần chạy và hết hiệu lực khi dừng lệnh. Chỉ cổng giao diện được chia sẻ; nginx bắt đăng nhập, giới hạn 20 request/giây mỗi IP cho `/api/` và chặn nhúng trang vào iframe.

## API

52 API, đều có tiền tố `/api/v1`:

| Phân hệ | Controller | Số API | Đường dẫn chính |
| --- | --- | --- | --- |
| Tài khoản cán bộ | `AdminUserController` | 6 | `/admin/roles`, `/admin/users` |
| Căn hộ, sổ hộ, dân cư | `ResidencyController` | 20 | `/apartments`, `/household-books`, `/residents`, `/residency-events`, `/residency-reports/roster` |
| Phí, đóng góp, hóa đơn | `BillingController` | 18 | `/fee-rates`, `/donation-campaigns`, `/fee-invoices`, `/fee-statements`, `/vehicles`, `/utility-bills` |
| Thu tiền | `ReceiptController` | 5 | `/debts`, `/receipts`, `/receipts/{id}/pdf` |
| Báo cáo thu | `ReportController` | 3 | `/reports/collections`, `/reports/apartment-balances`, `/reports/donations` |

Quy ước chung:

- **Định dạng dữ liệu.** JSON UTF-8. Ngày có dạng `2026-12-08`, kỳ có dạng `2026-12`. Thời điểm có dạng `2026-12-08T10:30:00+07:00` theo giờ Việt Nam; cơ sở dữ liệu lưu giờ UTC.
- **Phân trang.** Nhận `page` (từ 0) và `size` (mặc định 20, tối đa 100). Kết quả gồm `items`, `page`, `size`, `totalElements`, `totalPages`.
- **Lỗi.** Trả JSON có `code` để rẽ nhánh xử lý và `message` để hiển thị, ví dụ `{"code":"CAMPAIGN_CLOSED","message":"Đợt đóng góp đã đóng, ..."}`.
- **Xuất file.** Báo cáo nhận `format=json|pdf|xlsx`. Khi xuất PDF hoặc Excel, frontend đọc kết quả bằng `response.blob()`.
- **Lập phiếu thu.** `POST /receipts` cần header `Idempotency-Key` là UUID chữ thường. Gửi lại cùng UUID trả về phiếu đã lập thay vì tạo phiếu mới.

Chi tiết phân hệ dân cư: [`backend/docs/api-can-bo-can-ho-dan-cu.md`](backend/docs/api-can-bo-can-ho-dan-cu.md).

## Kiểm thử

Test tích hợp cần MySQL thật. Có thể dùng chính MySQL của Docker Compose, hoặc tạo nhanh một container riêng:

```bash
docker run -d --name bluemoon-test -e MYSQL_ROOT_PASSWORD=test -e MYSQL_DATABASE=bluemoon_design \
  -p 127.0.0.1:33061:3306 mysql:8.4

cd backend
DB_URL=jdbc:mysql://127.0.0.1:33061/bluemoon_design DB_USERNAME=root DB_PASSWORD=test ./mvnw test
```

## Tài liệu thiết kế

| Tài liệu | Nội dung |
| --- | --- |
| [`docs/README.md`](docs/README.md) | Tổng quan cơ sở dữ liệu và danh mục 16 sơ đồ: kiến trúc, FDD, use case, lớp, sequence, ERD |
| [`docs/DATA_DICTIONARY.md`](docs/DATA_DICTIONARY.md) | Kiểu dữ liệu, khóa, ràng buộc và ý nghĩa từng cột |
| [`docs/schema.sql`](docs/schema.sql), [`docs/seed.sql`](docs/seed.sql) | Lược đồ để tra cứu và dữ liệu mẫu |
| [`backend/docs/database.md`](backend/docs/database.md) | Ghi chú cơ sở dữ liệu cho backend |

## Quy trình làm việc nhóm

- `main` được bảo vệ: mọi thay đổi đi qua pull request và được review trước khi merge.
- Mỗi phân hệ phát triển trên một nhánh riêng: `feat/residency-admin`, `feat/billing`, `feat/collections-reports`. Sửa lỗi dùng nhánh `fix/...`.
- **Không tự sửa migration đã chạy hoặc entity.** Mọi thay đổi lược đồ cần cả nhóm thống nhất và được viết thành migration mới (`V2__...`).
- Commit message viết ngắn gọn bằng tiếng Việt, có tiền tố theo loại thay đổi: `feat`, `fix`, `refactor`, `build`, `docs`.

## Hạn chế hiện tại

- **Chưa có đăng nhập và phân quyền.** Các API đang mở. Mỗi phân hệ tạm lấy "người thao tác" theo một cách riêng:
  - dân cư dùng cấu hình, ID 4;
  - hóa đơn dùng cấu hình, ID 2;
  - thu tiền lấy từ header `X-User-Id` (giao diện gửi ID của cán bộ đang chọn), mặc định ID 1.
- **Đăng nhập ở giao diện chỉ là tạm thời.** Ở chế độ Live API, giao diện chỉ kiểm tra tài khoản có tồn tại và chưa bị khóa, chưa kiểm tra mật khẩu. 4 tài khoản trong dữ liệu mẫu đều đang khóa: mở khóa ở trang *Tài khoản cán bộ* trước khi đăng nhập.
- **Thư viện `zod` 3.x có cảnh báo bảo mật** (GHSA-mrhx-c7xc-m3w5, chỉ ảnh hưởng trình duyệt khi kiểm tra dữ liệu rất lớn). Bản sửa nằm ở zod 4, cần nâng `@hookform/resolvers` cùng lúc.
- **Mã vai trò khác tài liệu API.** Cơ sở dữ liệu và giao diện dùng `RESIDENT_OFFICER`, tài liệu API ghi `RESIDENCY_OFFICER`.

## Nhóm thực hiện

Nhóm 27 · IT3180

| Thành viên | Phụ trách |
| --- | --- |
| [@HoangChilll](https://github.com/HoangChilll) | Cán bộ, căn hộ và dân cư (`feat/residency-admin`) |
| [@kyrux29](https://github.com/kyrux29) | Phí, đóng góp và hóa đơn (`feat/billing`); cơ sở dữ liệu, UML; triển khai Docker |
| [@Afflech](https://github.com/Afflech) | Thu tiền và báo cáo (`feat/collections-reports`) |
| [@nekouwu159](https://github.com/nekouwu159) | Giao diện (`ui/`) |
