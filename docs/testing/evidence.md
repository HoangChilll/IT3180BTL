# Evidence · Bằng chứng kiểm thử BlueMoon

| Nhóm | Tệp | Cách đối chiếu |
| --- | --- | --- |
| BE-01–11 | [Maven](evidence/backend.txt) · [136 bản ghi Surefire](evidence/backend-cases.tsv) | Đối chiếu số ca từng lớp với từng phương thức JUnit. Cột cuối là kết quả, cột áp chót ghi API và vai trò cho ca tham số hóa BE-03 |
| UI Mock | [Log Edge](evidence/run.txt) · [Form đăng nhập](evidence/01.png) · [Mật khẩu](evidence/04.png) · [Khung hẹp](evidence/05.png) | Tra theo mã UI để kiểm tra focus, độ rộng và vị trí nút |
| UI Mock theo vai trò | [Bảng điều khiển](evidence/07.png) · [Giới hạn quyền](evidence/19.png) · [Phiếu](evidence/20.png) · [Hóa đơn](evidence/22.png) | Đối chiếu vai trò, mã căn, số phiếu và số tiền |
| UI-08–11 | [Log Live API](evidence/live.txt) · [Danh sách cán bộ](evidence/08.png) · [Thành viên QA01](evidence/11.png) | Xác nhận tài khoản, phiên sau đăng xuất và sổ hộ |
| UI-12–15 | [Hóa đơn](evidence/12.png) · [Phiếu thu](evidence/14.png) · [Công nợ sau thu](evidence/15.png) | Lần theo căn QA01, kỳ 12/2026 và phiếu PT-202612-0005 |
| Đối soát | [Trước thu](evidence/12-report.png) · [Sau thu](evidence/15-report.png) · [Truy vấn và kết quả MySQL](evidence/mysql.txt) | Số tiền tăng trên báo cáo phải bằng tổng các dòng phiếu và số nợ giảm |

## 1. Backend

Chạy từ thư mục gốc trên PowerShell với JDK 21 và Docker đang hoạt động.

```powershell
Push-Location backend
.\mvnw.cmd -B -ntp test
Pop-Location
```

Profile `test` khởi tạo MySQL qua Testcontainers. Không cần nạp dữ liệu Live cho bước này. Xem `backend/target/surefire-reports/TEST-*.xml` để lấy tên lớp, phương thức và kết quả. Để chạy riêng một nhóm, dùng `.\mvnw.cmd "-Dtest=CollectionsReportsApiTests" test` trong `backend/`.

## 2. Giao diện Mock

Cần Node.js 24, npm và Microsoft Edge. Mở cửa sổ PowerShell A tại gốc repo.

```powershell
$env:VITE_USE_MOCK = 'true'
npm.cmd ci --prefix ui
npm.cmd --prefix ui run build
npm.cmd --prefix ui run preview -- --host 127.0.0.1 --port 4273 --strictPort
```

Trong cửa sổ B tại gốc repo, cài Playwright Core vào thư mục tạm và chạy [smoke.cjs](smoke.cjs).

```powershell
$qa = Join-Path $env:TEMP 'bluemoon-qa'
npm.cmd install --prefix "$qa" --no-save playwright-core@1.67.0-alpha-2026-12-17
$env:NODE_PATH = Join-Path $qa 'node_modules'
node docs/testing/smoke.cjs
```

Không có Edge thì đặt `BROWSER_PATH` là đường dẫn tới Chrome hoặc Chromium trước khi chạy, ví dụ trên Linux:

```bash
BROWSER_PATH=/usr/bin/chromium node docs/testing/smoke.cjs
```

Giữ cửa sổ B cho bước kế tiếp. Dừng máy chủ xem trước ở A bằng Ctrl+C.

## 3. UI kết nối Spring Boot và MySQL

**Chỉ dùng cơ sở dữ liệu thử mới.** [live.cjs](live.cjs) sẽ tạo một phiếu thu thật trong CSDL đang kết nối. Dùng cổng 33094, 8080 và 5173 còn trống. Nếu đã có container cùng tên, dừng quy trình để tránh nạp nhầm dữ liệu.

Trong B, tạo MySQL tạm và đặt mật khẩu ngẫu nhiên cho lần chạy này.

```powershell
$env:MYSQL_PASSWORD = [guid]::NewGuid().ToString('N')
$env:QA_PASSWORD = 'Qa9' + [guid]::NewGuid().ToString('N')
docker run --rm -d --name bluemoon-qa-live -p 127.0.0.1:33094:3306 -e MYSQL_RANDOM_ROOT_PASSWORD=yes -e MYSQL_DATABASE=bluemoon_design -e MYSQL_USER=qa -e MYSQL_PASSWORD mysql:8.4 --default-time-zone=+00:00
```

Khi MySQL sẵn sàng, trong B khởi động backend để Flyway tạo bảng. Lưu ý lệnh đóng gói bên dưới dùng kết quả kiểm thử ở bước 1.

```powershell
$env:DB_URL = 'jdbc:mysql://127.0.0.1:33094/bluemoon_design'
$env:DB_USERNAME = 'qa'
$env:DB_PASSWORD = $env:MYSQL_PASSWORD
$env:DEMO_ACCOUNT_PASSWORD = $env:QA_PASSWORD
Push-Location backend
.\mvnw.cmd -B -ntp -DskipTests package
Pop-Location
$api = Start-Process java -ArgumentList '-jar','backend/target/backend-0.0.1-SNAPSHOT.jar','--server.address=127.0.0.1','--server.port=8080' -WindowStyle Hidden -PassThru
```

Trong A, chạy giao diện Live với Vite chuyển tiếp API sang backend ở cổng 8080.

```powershell
$env:VITE_USE_MOCK = 'false'
npm.cmd --prefix ui run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Trong B, khi backend đã khởi động, kiểm tra trạng thái, nạp dữ liệu một lần rồi chạy UI-08–15.

```powershell
if ($api.HasExited) { throw 'Backend thử đã dừng' }
if ((Invoke-RestMethod http://127.0.0.1:5173/api/v1/health).status -ne 'UP') { throw 'API chưa sẵn sàng' }
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$env:MYSQL_PWD = $env:MYSQL_PASSWORD
Get-Content -Raw -Encoding UTF8 docs/seed.sql,docs/testing/qa01.sql |
  docker exec -i -e MYSQL_PWD bluemoon-qa-live mysql --default-character-set=utf8mb4 -uqa bluemoon_design
if ($LASTEXITCODE -ne 0) { throw 'Kiểm tra dữ liệu thử trước khi tiếp tục' }
$env:QA_CREATE_RECEIPT = 'QA01'
node docs/testing/live.cjs
```

Hai script in đường dẫn thư mục tạm chứa ảnh và log. Đối chiếu số phiếu với [câu SQL](evidence/mysql.txt), thay khoảng thời gian tháng 12/2026 bằng kỳ thu thực tế theo giờ UTC. Kiểm tra dữ liệu trước khi thử lại giao dịch. Không đưa mật khẩu, cookie hoặc dữ liệu thật vào tài liệu.

Sau khi lưu bằng chứng, dừng Vite ở A bằng Ctrl+C. Trong B dừng đúng backend và container tạm vừa tạo. Container có `--rm` nên dữ liệu thử sẽ bị xóa khi dừng.

```powershell
if (!$api.HasExited) { Stop-Process -InputObject $api }
docker stop bluemoon-qa-live
```

Đóng hai cửa sổ thử nghiệm để bỏ các biến môi trường trong phiên.
