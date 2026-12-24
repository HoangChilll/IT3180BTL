# BlueMoon: quản lý chung cư

![Java 21](https://img.shields.io/badge/Java-21-007396?logo=openjdk&logoColor=white)
![Spring Boot 4.2](https://img.shields.io/badge/Spring%20Boot-4.2-6DB33F?logo=springboot&logoColor=white)
![MySQL 8.4](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Phần mềm cho ban quản trị chung cư: quản lý căn hộ và nhân khẩu, lập hóa đơn phí hằng tháng, thu tiền, in phiếu thu, theo dõi công nợ.

Bài tập lớn học phần **IT3180, Nhập môn Công nghệ phần mềm**, nhóm 27.

![Bảng điều khiển: mỗi ô cửa sổ là một căn hộ, sáng đèn khi căn đã nộp đủ phí của tháng](docs/anh/bang-dieu-khien.png)

**Xem thử nhanh nhất** (chỉ cần Node.js 20 trở lên, không cần backend hay MySQL):

```bash
cd ui
npm ci
npm run dev      # mở http://localhost:5173, bấm Đăng nhập
```

Muốn chạy đủ cả backend và cơ sở dữ liệu, xem [Chạy nhanh bằng Docker](#chạy-nhanh-bằng-docker).

## Mục lục

- [Tính năng](#tính-năng)
- [Giao diện](#giao-diện)
- [Kiến trúc và công nghệ](#kiến-trúc-và-công-nghệ)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Bảng lệnh](#bảng-lệnh)
- [Chạy nhanh bằng Docker](#chạy-nhanh-bằng-docker)
- [Chạy để phát triển](#chạy-để-phát-triển)
- [Cấu hình](#cấu-hình)
- [Deploy giao diện lên Vercel](#deploy-giao-diện-lên-vercel)
- [API](#api)
- [Kiểm thử](#kiểm-thử)
- [Tài liệu thiết kế](#tài-liệu-thiết-kế)
- [Quy trình làm việc nhóm](#quy-trình-làm-việc-nhóm)
- [Hạn chế hiện tại](#hạn-chế-hiện-tại)
- [Nhóm thực hiện](#nhóm-thực-hiện)

## Tính năng

### Căn hộ và cư dân

- Hồ sơ căn hộ, sổ hộ khẩu, người đại diện theo từng thời kỳ; tách sổ, thêm nhân khẩu.
- Ghi nhận tạm trú, tạm vắng, chuyển căn, chuyển đi và in phiếu khai báo PDF.
- Xuất danh sách nhân khẩu tại một ngày chốt ra Excel.

### Phí và hóa đơn

- Đơn giá theo ngày hiệu lực; hóa đơn đã lập giữ nguyên đơn giá cũ.
- Lập hóa đơn cả tòa nhà theo tháng; lập lại không tạo trùng.
- Đợt đóng góp tự nguyện, bảng kê phí từng căn, xe gửi hầm, hóa đơn thu hộ điện, nước, Internet.

### Thu tiền và báo cáo

- Tra công nợ theo căn, thu nhiều khoản trên một phiếu, thu một phần, in phiếu PDF.
- Mất mạng giữa lúc thu thì gửi lại đúng phiếu đó, không thu hai lần.
- Báo cáo thu theo tháng hoặc quý, công nợ từng căn, danh sách đóng góp; xuất PDF hoặc Excel.

### Tài khoản và phân quyền

- Bốn vai trò: Trưởng Ban quản trị, Kế toán, Thủ quỹ, Cán bộ dân cư. Mỗi trang và API chỉ mở cho vai trò được cấp.
- Sai mật khẩu 5 lần thì tạm khóa 15 phút; Trưởng Ban quản trị khóa, mở khóa và đặt lại mật khẩu cho cán bộ.

## Giao diện

| Đăng nhập | Quầy thu tiền | Báo cáo tài chính |
| --- | --- | --- |
| ![Trang đăng nhập](docs/anh/dang-nhap.png) | ![Quầy thu tiền](docs/anh/quay-thu.png) | ![Báo cáo tài chính](docs/anh/bao-cao.png) |

- Bảng điều khiển vẽ mặt đứng tòa nhà, mỗi căn một ô cửa sổ: sáng là đã nộp đủ, sáng nửa là nộp một phần, tối là chưa nộp. Bấm vào ô để mở hồ sơ căn.
- Trạng thái luôn có cả hình và chữ, không chỉ dựa vào màu.
- Dùng được trên điện thoại và bằng bàn phím.

Màu, phông chữ và các lớp CSS dùng chung: [`ui/README.md`](ui/README.md).

## Kiến trúc và công nghệ

![Kiến trúc phân tầng](docs/so-do/01-kien-truc.svg)

| Thành phần | Công nghệ |
| --- | --- |
| Backend | <ul><li>Java 21, Spring Boot 4.2 (Spring Web MVC, Spring Security, Spring Data JPA, Bean Validation).</li><li>Hibernate 7 ở chế độ `validate`: chỉ kiểm tra ánh xạ, không tự sửa bảng.</li></ul> |
| Cơ sở dữ liệu | <ul><li>MySQL 8.4, `utf8mb4`.</li><li>Flyway quản lý migration; 17 bảng nghiệp vụ.</li></ul> |
| Xuất file | OpenPDF với font Liberation nhúng Unicode cho PDF tiếng Việt; Apache POI cho Excel |
| Giao diện | React 18, TypeScript, Vite, Tailwind CSS, Recharts |
| Triển khai | Docker Compose: MySQL, backend, nginx phục vụ giao diện và chuyển tiếp `/api/` |

Backend chia theo tầng: **Controller → Service → Repository → Entity**. Các file được xếp **theo chức năng**: controller, service và DTO của một chức năng nằm chung một thư mục. DTO của mỗi controller gom vào một file `<Nhóm>Dtos.java`. Entity, repository và enum dùng chung vì nhiều chức năng cùng cần.

Giao diện dùng **đúng tên thư mục của backend**: trang nằm ở `ui/src/features/billing` thì code xử lý nằm ở gói `billing`.

Muốn biết một chức năng nằm ở file và hàm nào, xem [**Bản đồ code**](docs/ban-do-code.md).

## Cấu trúc thư mục

```text
IT3180BTL/
├── backend/                        Spring Boot API
│   ├── src/main/java/congnghephanmem/backend/
│   │   ├── staff/                  Đăng nhập, tài khoản cán bộ
│   │   ├── residency/              Căn hộ, sổ hộ, cư dân, biến động, báo cáo nhân khẩu
│   │   ├── billing/                Đơn giá, đợt đóng góp, hóa đơn phí, xe, thu hộ
│   │   ├── collection/             Công nợ và phiếu thu
│   │   ├── report/                 Báo cáo thu tiền, công nợ, đóng góp
│   │   ├── security/               Phiên đăng nhập và ma trận quyền
│   │   ├── common/                 Dùng chung: lỗi, phân trang, thời gian, xuất PDF/Excel
│   │   ├── entity/  repository/    Ánh xạ bảng và truy vấn (dùng chung)
│   │   └── enums/                  Giá trị cố định: loại phí, loại xe, trạng thái
│   ├── src/main/resources/db/migration/   Migration Flyway
│   └── src/test/                   Test, xếp theo cùng cấu trúc
├── ui/                             Giao diện React (Vite) và cấu hình nginx
│   └── src/
│       ├── features/               Cùng tên với backend: staff, residency, billing, collection, report
│       │                           và dashboard. Mỗi thư mục có trang, hộp thoại, API và kiểu dữ liệu
│       ├── components/             Khung trang, hộp thoại, ô nhập, nhãn trạng thái, phân trang dùng chung
│       ├── lib/                    Tiện ích dùng chung: gọi API, định dạng, quyền, thông báo
│       └── mock/                   Dữ liệu mẫu khi chạy không cần backend
├── docs/                           Tài liệu đọc hiểu, bản đồ code, API, từ điển dữ liệu, dữ liệu mẫu
│   ├── so-do/                      16 sơ đồ UML và ERD
│   ├── anh/                        Ảnh chụp giao diện
│   └── testing/                    Kế hoạch, kịch bản và kết quả kiểm thử
├── deploy/seed-demo.sh             Nạp dữ liệu mẫu khi chạy bằng Docker
├── .github/workflows/ci.yml        Tự chạy test backend và build giao diện
└── docker-compose.yml
```

## Bảng lệnh

Cột **Thư mục** là nơi cần đứng khi gõ lệnh. Trên Windows PowerShell, thay `./mvnw` bằng `.\mvnw.cmd`; các lệnh khác giữ nguyên.

| Việc cần làm | Thư mục | Lệnh |
| --- | --- | --- |
| Chạy toàn bộ hệ thống | gốc repo | `docker compose up -d --build` |
| Xem trạng thái | gốc repo | `docker compose ps` |
| Xem log backend | gốc repo | `docker compose logs -f backend` |
| Dừng, giữ dữ liệu | gốc repo | `docker compose down` |
| Chạy riêng backend (cần MySQL, xem [bên dưới](#backend)) | `backend/` | `./mvnw spring-boot:run` |
| Chạy toàn bộ test backend (cần Docker) | `backend/` | `./mvnw test` |
| Chạy một lớp test | `backend/` | `./mvnw test -Dtest=ReceiptControllerTests` |
| Đóng gói backend thành file `.jar` | `backend/` | `./mvnw package -DskipTests` |
| Cài thư viện giao diện | `ui/` | `npm ci` |
| Chạy riêng giao diện | `ui/` | `npm run dev` |
| Kiểm tra kiểu và build giao diện | `ui/` | `npm run build` |
| Kiểm tra cấu hình Vercel (Node.js 22 trở lên) | `ui/` | `npm run check:vercel` |

## Chạy nhanh bằng Docker

Cần Docker Desktop, hoặc Docker Engine có plugin `docker compose`. Tại thư mục gốc của repo:

```bash
cp .env.example .env          # không bắt buộc: đổi mật khẩu, cổng
docker compose up -d --build
```

Lần đầu mất vài phút để tải image và build. Khi `docker compose ps` báo backend là `healthy`:

| Thành phần | Địa chỉ | Ghi chú |
| --- | --- | --- |
| Giao diện | http://localhost:3000 | Theo `UI_PORT` trong `.env` nếu đã đổi. nginx phục vụ bản build và chuyển tiếp `/api/` sang backend |
| API | http://localhost:8081/api/v1 | Cũng gọi được qua giao diện tại http://localhost:3000/api/v1 |
| MySQL 8.4 | chỉ trong mạng Docker | Dữ liệu nằm trong volume `bluemoon_db-data` |

Khi khởi động lần đầu:

1. MySQL khởi động.
2. Backend chạy Flyway để tạo bảng.
3. Dịch vụ `seed` nạp [`docs/seed.sql`](docs/seed.sql) vào DB còn trống. DB mẫu tạo từ bản cũ chỉ được thêm các tài khoản đăng nhập còn thiếu; dữ liệu đã có không bị thay đổi.

Đăng nhập bằng một trong bốn tài khoản mẫu, mật khẩu ban đầu là `BlueMoon2026` (đổi bằng `DEMO_ACCOUNT_PASSWORD`):

| Tên đăng nhập | Vai trò |
| --- | --- |
| `admin.quan` | Trưởng Ban quản trị |
| `kt.thuha` | Kế toán |
| `tq.lananh` | Thủ quỹ |
| `dc.hoangnam` | Cán bộ dân cư |

Nếu chưa đăng nhập được:

| Hiện tượng | Nguyên nhân và cách xử lý |
| --- | --- |
| Trình duyệt hiện cửa sổ popup hỏi mật khẩu | `.env` đang đặt `BASIC_AUTH_USER` và `BASIC_AUTH_PASSWORD`. Để trống cả hai rồi chạy `docker compose up -d ui` |
| Báo sai tên đăng nhập hoặc mật khẩu | Xem `docker compose logs seed` để biết tài khoản mẫu đã được tạo chưa. Mật khẩu ban đầu là `DEMO_ACCOUNT_PASSWORD`, trừ khi tài khoản đã đổi mật khẩu |
| Tài khoản `demo.*` báo bị khóa | Đúng thiết kế: các tài khoản này chỉ để minh họa dữ liệu. Dùng bốn tài khoản ở bảng trên |
| Tài khoản bị khóa tạm | Đã nhập sai 5 lần. Đợi 15 phút hoặc nhờ `admin.quan` đặt lại mật khẩu |
| Không mở được trang | Kiểm tra cổng `UI_PORT` trong `.env` và trạng thái ở `docker compose ps` |

Gọi thử API bằng curl, giữ cookie phiên trong file `phien.txt`:

```bash
curl -c phien.txt -H 'Content-Type: application/json' \
  -d '{"username":"kt.thuha","password":"BlueMoon2026"}' http://localhost:8081/api/v1/auth/login
curl -b phien.txt http://localhost:8081/api/v1/apartments
curl -b phien.txt -o phieu-thu.pdf http://localhost:8081/api/v1/receipts/1/pdf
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
export DEMO_ACCOUNT_PASSWORD=BlueMoon2026   # để đăng nhập bằng tài khoản mẫu
./mvnw spring-boot:run
```

Trên Windows PowerShell:

```powershell
$env:DB_USERNAME="root"; $env:DB_PASSWORD="matkhau"
$env:DEMO_ACCOUNT_PASSWORD="BlueMoon2026"
.\mvnw.cmd spring-boot:run
```

Backend chạy ở http://localhost:8080. Flyway tự tạo bảng ở lần chạy đầu. Để có dữ liệu mẫu, chạy `SOURCE docs/seed.sql;` trong MySQL sau khi bảng đã được tạo.

### Giao diện

Yêu cầu Node.js 20 trở lên. Từ thư mục `ui/`:

```bash
npm ci
npm run dev                      # http://localhost:5173
```

Giao diện có hai nguồn dữ liệu, chuyển bằng nút ở góc phải thanh trên cùng hoặc ở trang đăng nhập (chuyển xong cần đăng nhập lại):

- **Dữ liệu mẫu:** dữ liệu giả trong trình duyệt, không cần backend. Mặc định khi chạy `npm run dev` (`VITE_USE_MOCK=true`).
- **Dữ liệu máy chủ:** gọi backend qua `/api/v1`. Vite chuyển tiếp `/api` sang `http://localhost:8080`. Bản Docker mặc định dùng chế độ này.

## Cấu hình

### Backend

| Biến môi trường | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/bluemoon_design` | Địa chỉ JDBC của MySQL |
| `DB_USERNAME`, `DB_PASSWORD` | không có | Tài khoản MySQL, bắt buộc |
| `DEMO_ACCOUNT_PASSWORD` | trống | Mật khẩu ban đầu của tài khoản trong `docs/seed.sql`. Trống thì các tài khoản đó không đăng nhập được |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | trống | Tạo 4 vai trò và tài khoản quản trị đầu tiên khi bảng `users` trống (không dùng dữ liệu mẫu) |
| `SESSION_COOKIE_SECURE` | `false` | Đặt `true` khi chạy qua HTTPS |
| `PORT` | `8080` | Cổng backend lắng nghe |
| `SPRING_PROFILES_ACTIVE` | trống | `cloud` để lưu phiên đăng nhập trong database, dùng khi backend chạy trên Vercel |

### Docker Compose (file `.env`, xem [`.env.example`](.env.example))

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `MYSQL_ROOT_PASSWORD`, `DB_USERNAME`, `DB_PASSWORD` | `bluemoon-root`, `bluemoon`, `bluemoon` | Tài khoản MySQL. Đổi trước khi chạy trên máy chủ |
| `UI_PORT`, `API_PORT` | `3000`, `8081` | Cổng trên máy chạy Docker |
| `BIND_ADDRESS` | `127.0.0.1` | `0.0.0.0` để máy khác trong mạng truy cập được |
| `SEED_DEMO_DATA` | `true` | Nạp dữ liệu mẫu vào DB trống |
| `DEMO_ACCOUNT_PASSWORD` | `BlueMoon2026` | Mật khẩu ban đầu của tài khoản mẫu. **Đổi trước khi mở ra ngoài máy** |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SESSION_COOKIE_SECURE` | trống, trống, `false` | Như bảng của backend |
| `UI_USE_MOCK` | `false` | `true` để bản build giao diện mặc định dùng dữ liệu giả |
| `BASIC_AUTH_USER`, `BASIC_AUTH_PASSWORD` | trống | Đặt cả hai để bắt đăng nhập HTTP Basic cho toàn bộ trang và API qua nginx |

> [!WARNING]
> Mật khẩu mẫu `BlueMoon2026` được công khai trong repo này. Khi mở ra ngoài máy (`BIND_ADDRESS=0.0.0.0`, tunnel, máy chủ công khai), đổi `DEMO_ACCOUNT_PASSWORD` và nên đặt thêm `BASIC_AUTH_USER`, `BASIC_AUTH_PASSWORD`.

### Chia sẻ tạm qua tunnel

Dùng [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/) để có địa chỉ HTTPS công khai mà không cần mở cổng:

```bash
# 1. Đặt BASIC_AUTH_USER và BASIC_AUTH_PASSWORD trong .env, rồi khởi động lại giao diện
docker compose up -d ui

# 2. Mở tunnel tới cổng giao diện (UI_PORT)
cloudflared tunnel --url http://localhost:3000
```

Lệnh in ra địa chỉ dạng `https://<tên-ngẫu-nhiên>.trycloudflare.com`. Địa chỉ đổi mỗi lần chạy và hết hiệu lực khi dừng lệnh. Chỉ cổng giao diện được chia sẻ; nginx bắt đăng nhập, giới hạn 20 request/giây mỗi IP cho `/api/` và chặn nhúng trang vào iframe.

## Deploy giao diện lên Vercel

Muốn deploy cả MySQL và backend, làm theo [`docs/deploy.md`](docs/deploy.md). Mục này chỉ nói về giao diện.

Cấu hình nằm ở [`ui/vercel.ts`](ui/vercel.ts). Vercel chạy phần giao diện; backend và MySQL chạy ở máy chủ khác có HTTPS.

1. Vào [vercel.com/new](https://vercel.com/new), đăng nhập bằng GitHub và chọn repo này.
2. Ở **Root Directory**, chọn `ui` (bắt buộc, vì `package.json` và `vercel.ts` nằm trong đó). Các ô build khác để nguyên.
3. Ở **Environment Variables**, chọn nguồn dữ liệu:

   | `BACKEND_URL` | Kết quả |
   | --- | --- |
   | Không đặt | Bản dùng thử với dữ liệu mẫu trong trình duyệt, không cần backend |
   | `https://api.example.com` | Dùng backend thật. Chỉ ghi tên miền, không kèm `/api/v1` |

4. Bấm **Deploy**. Từ đó mỗi lần merge vào `main`, Vercel tự deploy lại.

Tài khoản Vercel chỉ chọn được repo mà chủ repo đã cấp quyền cho Vercel trên GitHub. Nếu không thấy repo, nhờ chủ repo làm các bước trên, hoặc deploy từ máy mình (không tự deploy lại khi `main` đổi):

```bash
cd ui
npx vercel login
npx vercel link                              # tạo project mới, giữ các lựa chọn mặc định
npx vercel env add BACKEND_URL production    # bỏ qua nếu chỉ cần bản dùng thử
npx vercel --prod
```

Đổi `BACKEND_URL` xong phải bấm **Redeploy**. Nên chỉ đặt biến này cho môi trường **Production**, để bản xem trước của pull request dùng dữ liệu mẫu.

Trình duyệt gọi `/api` trên chính địa chỉ Vercel rồi Vercel chuyển tiếp sang backend, nên không cần cấu hình CORS. Phía backend cần:

- `SESSION_COOKIE_SECURE=true`.
- `DEMO_ACCOUNT_PASSWORD` khác mật khẩu mẫu `BlueMoon2026`, vì mật khẩu này công khai trong repo.
- `PORT` theo cổng nhà cung cấp yêu cầu, nếu khác `8080`.
- `SPRING_PROFILES_ACTIVE=cloud` nếu backend có thể tự tắt hoặc chạy nhiều bản. Không bật thì phiên nằm trong bộ nhớ: chỉ chạy **một** bản, và khởi động lại là mọi người phải đăng nhập lại.

HTTP Basic và giới hạn 20 request/giây là của nginx trong bản Docker, không có trên Vercel.

Để thử nhanh với backend Docker trên máy mình, chạy `cloudflared tunnel --url http://localhost:8081` (cổng `API_PORT`) rồi đặt địa chỉ in ra vào `BACKEND_URL`. Địa chỉ này đổi mỗi lần chạy lệnh.

Nếu deploy gặp lỗi:

| Hiện tượng | Cách xử lý |
| --- | --- |
| Build báo không tìm thấy `package.json`, hoặc trang trả 404 ở mọi đường dẫn | **Root Directory** chưa phải `ui`. Sửa trong Project Settings rồi Redeploy |
| Build dừng với thông báo `BACKEND_URL phải có dạng https://ten-mien` | Chỉ ghi tên miền có `https://`, không kèm `/api/v1` |
| Trang vẫn dùng dữ liệu mẫu dù đã đặt `BACKEND_URL` | Chưa Redeploy, hoặc trình duyệt còn nhớ lựa chọn cũ: bấm **Dùng dữ liệu máy chủ** ở trang đăng nhập |
| Đăng nhập xong lại bị đưa về trang đăng nhập | Backend vừa khởi động lại, hoặc đang chạy nhiều bản nên phiên không khớp |

## API

53 API nghiệp vụ, 4 API đăng nhập và 1 API kiểm tra hoạt động, đều có tiền tố `/api/v1`:

| Phân hệ | Controller | Số API | Đường dẫn chính |
| --- | --- | --- | --- |
| Đăng nhập | `AuthController` | 4 | `/auth/login`, `/auth/me`, `/auth/change-password`, `/auth/logout` |
| Kiểm tra hoạt động | `HealthController` | 1 | `/health` |
| Tài khoản cán bộ | `AdminUserController` | 7 | `/admin/roles`, `/admin/users` |
| Căn hộ | `ApartmentController` | 4 | `/apartments` |
| Sổ hộ, người đại diện | `HouseholdController` | 8 | `/apartments/{id}/household-books`, `/household-books/{id}` |
| Cư dân | `ResidentController` | 3 | `/residents` |
| Biến động cư trú | `ResidencyEventController` | 4 | `/residents/{id}/residency-events`, `/residency-events` |
| Báo cáo nhân khẩu | `RosterController` | 1 | `/residency-reports/roster` |
| Đơn giá phí | `FeeRateController` | 2 | `/fee-rates` |
| Đợt đóng góp | `CampaignController` | 4 | `/donation-campaigns` |
| Hóa đơn phí, bảng kê | `InvoiceController` | 4 | `/fee-invoices`, `/fee-statements` |
| Xe gửi hầm | `VehicleController` | 4 | `/vehicles` |
| Hóa đơn thu hộ | `UtilityBillController` | 4 | `/utility-bills` |
| Công nợ | `DebtController` | 1 | `/debts` |
| Phiếu thu | `ReceiptController` | 4 | `/receipts`, `/receipts/{id}/pdf` |
| Báo cáo thu | `ReportController` | 3 | `/reports/collections`, `/reports/apartment-balances`, `/reports/donations` |

### Phân quyền

| API | Trưởng BQT `ADMIN` | Kế toán `ACCOUNTANT` | Thủ quỹ `CASHIER` | Cán bộ dân cư `RESIDENT_OFFICER` |
| --- | :---: | :---: | :---: | :---: |
| `/admin/**` | ✓ | | | |
| `GET /apartments`, `GET /apartments/{id}` | ✓ | ✓ | ✓ | ✓ |
| Thêm, sửa căn hộ; sổ hộ, cư dân, biến động, báo cáo nhân khẩu | ✓ | | | ✓ |
| `/fee-rates`, `/fee-invoices`, `/fee-statements`, `/utility-bills` | ✓ | ✓ | | |
| Xem `/donation-campaigns` | ✓ | ✓ | ✓ | |
| Tạo, sửa `/donation-campaigns` | ✓ | ✓ | | |
| `/vehicles` | ✓ | ✓ | | ✓ |
| `/debts`, `/receipts` | ✓ | ✓ | ✓ | |
| `/reports/**` | ✓ | ✓ | | |

- Ma trận theo sơ đồ use case trong `docs/`, khai báo tại `SecurityConfig.java`. API chưa khai báo quyền sẽ bị từ chối; `ApiPermissionTests` kiểm tra toàn bộ ma trận.
- Phiên lưu phía máy chủ, trình duyệt giữ cookie `BLUEMOON_SESSION` (HttpOnly, SameSite=Strict), hết hạn sau 2 giờ không thao tác. Khởi động lại backend thì cần đăng nhập lại.
- Khóa tài khoản, đổi vai trò, đổi hoặc đặt lại mật khẩu có hiệu lực ngay với phiên đang mở.
- Người thao tác ghi trong dữ liệu luôn là cán bộ đang đăng nhập. Header `X-User-Id` không còn được dùng.
- Chưa đăng nhập trả `401 UNAUTHENTICATED`, sai vai trò trả `403 FORBIDDEN`, tài khoản bị khóa trả `423`.

Quy ước chung:

- **Định dạng dữ liệu.** JSON UTF-8. Ngày có dạng `2026-12-08`, kỳ có dạng `2026-12`. Thời điểm có dạng `2026-12-08T10:30:00+07:00` theo giờ Việt Nam; cơ sở dữ liệu lưu giờ UTC.
- **Phân trang.** Nhận `page` (từ 0) và `size` (mặc định 20, tối đa 100). Kết quả gồm `items`, `page`, `size`, `totalElements`, `totalPages`.
- **Lỗi.** Trả JSON có `code` để rẽ nhánh xử lý và `message` để hiển thị, ví dụ `{"code":"CAMPAIGN_CLOSED","message":"Đợt đóng góp đã đóng, ..."}`.
- **Xuất file.** Báo cáo nhận `format=json|pdf|xlsx`. Khi xuất PDF hoặc Excel, frontend đọc kết quả bằng `response.blob()`.
- **Lập phiếu thu.** `POST /receipts` cần header `Idempotency-Key` là UUID chữ thường. Gửi lại cùng UUID trả về phiếu đã lập thay vì tạo phiếu mới.

Chi tiết phân hệ dân cư: [`docs/api-can-bo-can-ho-dan-cu.md`](docs/api-can-bo-can-ho-dan-cu.md).

## Kiểm thử

Test tích hợp cần MySQL thật. Khi máy đã có Docker, chạy `./mvnw test` trong `backend/` sẽ tự khởi tạo MySQL 8.4 qua Testcontainers. Ngoài ra, có thể dùng MySQL của Docker Compose hoặc tạo container riêng:

```bash
docker run -d --name bluemoon-test -e MYSQL_ROOT_PASSWORD=test -e MYSQL_DATABASE=bluemoon_design \
  -p 127.0.0.1:33061:3306 mysql:8.4

cd backend
DB_URL=jdbc:mysql://127.0.0.1:33061/bluemoon_design DB_USERNAME=root DB_PASSWORD=test ./mvnw test
```

Với giao diện, `npm run build` kiểm tra kiểu dữ liệu và biến thừa. Ngoài ra có hai kịch bản chạy trên trình duyệt thật bằng `playwright-core` và Microsoft Edge (hoặc Chrome, Chromium qua biến `BROWSER_PATH`):

| Kịch bản | Kiểm tra | Cần có |
| --- | --- | --- |
| [`docs/testing/smoke.cjs`](docs/testing/smoke.cjs) | Đăng nhập, phân quyền, màn hình điện thoại, tra cứu với dữ liệu mẫu | Bản build chạy ở cổng 4273 (`npx vite preview --port 4273`) |
| [`docs/testing/live.cjs`](docs/testing/live.cjs) | Luồng thu tiền từ tra nợ đến báo cáo với backend thật | Cơ sở dữ liệu **thử riêng** đã nạp `docs/seed.sql` và `docs/testing/qa01.sql` |

Mỗi pull request được GitHub Actions chạy lại toàn bộ test backend và build giao diện.

## Tài liệu thiết kế

| Tài liệu | Nội dung |
| --- | --- |
| [`docs/BlueMoon-tai-lieu-doc-hieu.pdf`](docs/BlueMoon-tai-lieu-doc-hieu.pdf) | **Bản PDF đầy đủ, 31 trang:** nghiệp vụ, kiến trúc, dữ liệu, luồng code, API, cách chạy |
| [`docs/doc-hieu-source.md`](docs/doc-hieu-source.md) | **Đọc trước tiên:** code chạy thế nào, các luồng chính và câu hỏi tự kiểm tra |
| [`docs/ban-do-code.md`](docs/ban-do-code.md) | Chức năng nào nằm ở file và hàm nào, cách thêm một API |
| [`docs/README.md`](docs/README.md) | Tổng quan cơ sở dữ liệu và danh mục 16 sơ đồ: kiến trúc, FDD, use case, lớp, sequence, ERD |
| [`docs/DATA_DICTIONARY.md`](docs/DATA_DICTIONARY.md) | Kiểu dữ liệu, khóa, ràng buộc và ý nghĩa từng cột |
| [`docs/deploy.md`](docs/deploy.md) | Deploy MySQL lên Railway, giao diện lên Vercel, backend lên Vercel hoặc Railway |
| [`docs/seed.sql`](docs/seed.sql) | Dữ liệu mẫu |
| [`docs/api-can-bo-can-ho-dan-cu.md`](docs/api-can-bo-can-ho-dan-cu.md) | Chi tiết 26 API cán bộ, căn hộ và dân cư |

## Quy trình làm việc nhóm

- `main` được bảo vệ: mọi thay đổi đi qua pull request và được review trước khi merge.
- Mỗi phân hệ phát triển trên một nhánh riêng: `feat/residency-admin`, `feat/billing`, `feat/collections-reports`. Sửa lỗi dùng nhánh `fix/...`.
- **Không tự sửa migration đã chạy hoặc entity.** Mọi thay đổi lược đồ cần cả nhóm thống nhất và được viết thành migration mới (`V2__...`).
- Commit message viết ngắn gọn bằng tiếng Việt, có tiền tố theo loại thay đổi: `feat`, `fix`, `refactor`, `build`, `docs`.

## Hạn chế hiện tại

- **Chưa bắt buộc đổi mật khẩu sau khi được đặt lại.** Cần thêm cột vào bảng `users`, tức là một migration mới cả nhóm thống nhất.

## Nhóm thực hiện

| Thành viên | Phụ trách |
| --- | --- |
| [@HoangChilll](https://github.com/HoangChilll) | Cán bộ, căn hộ và dân cư (`feat/residency-admin`); cơ sở dữ liệu |
| [@kyrux29](https://github.com/kyrux29) | Phí, đóng góp và hóa đơn (`feat/billing`); UML; triển khai Docker |
| [@Afflech](https://github.com/Afflech) | Thu tiền và báo cáo (`feat/collections-reports`) |
| [@nekouwu159](https://github.com/nekouwu159) | Giao diện (`ui/`) |
