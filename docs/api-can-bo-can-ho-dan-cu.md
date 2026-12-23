# BlueMoon · Hướng dẫn 26 API quản lý cán bộ, căn hộ và dân cư

Gói `staff` có `AdminUserController` phụ trách tài khoản cán bộ (A01–A06). Gói `residency` phụ trách A07–A26, mỗi controller một nhóm: `ApartmentController` (A07–A10), `HouseholdController` (A11–A17, A20), `ResidentController` (A18, A19, A21), `ResidencyEventController` (A22–A25), `RosterController` (A26).

## Quy ước khi gọi

- Mọi đường dẫn dưới đây có thêm tiền tố chung `/api/v1` như các nhánh khác, ví dụ A01 là `http://localhost:8080/api/v1/admin/roles` khi chạy local với cổng mặc định. Cần đăng nhập trước bằng `POST /api/v1/auth/login` và gửi kèm cookie phiên. A01–A06 dành cho `ADMIN`; A07, A08 cho mọi vai trò; A09–A26 cho `ADMIN` và `RESIDENT_OFFICER`.
- `GET` nhận bộ lọc qua query string. `POST` và `PATCH` nhận body JSON với `Content-Type: application/json`. Khi thành công, `POST` trả `201`; các thao tác đọc và cập nhật trả `200`.
- Ngày dùng định dạng `YYYY-MM-DD`. Thời điểm như `createdAt`, `lastLoginAt` trả theo giờ Việt Nam, dạng `2026-12-08T10:30:00+07:00`. Danh sách phân trang nhận `page` từ 0 và `size` từ 1, mặc định là `page=0&size=20`. Kết quả gồm `items`, `page`, `size`, `totalElements` và `totalPages`.
- Khi có lỗi, API trả JSON gồm `code`, `message` và `statusCode`, kể cả khi tải PDF hoặc Excel. `code` là `INVALID_REQUEST` cho lỗi `400`, `DUPLICATE_RECORD` khi trùng dữ liệu, còn lại là tên trạng thái HTTP như `NOT_FOUND`. Ví dụ, tạo căn hộ có mã đã tồn tại trả HTTP `409` với `{"code":"DUPLICATE_RECORD","message":"Dữ liệu đã tồn tại","statusCode":409}`.
- Khi sửa một phần bằng `PATCH`, chỉ gửi các trường cần đổi. Ví dụ, `{"phone":null}` trong A05 sẽ xóa số điện thoại, còn `{"fullName":"Nguyễn Minh An"}` chỉ đổi họ tên.
- Các thao tác cần lưu cán bộ thực hiện lấy ID của người đang đăng nhập.

## 1. Tài khoản cán bộ

| Mã và API | Dùng khi nào | Dữ liệu gửi và kết quả |
|---|---|---|
| A01 · `GET /admin/roles` | Điền ô chọn vai trò khi tạo hoặc sửa tài khoản. | Trả mảng gồm `code` và `name`. Hiển thị `name` cho người dùng và gửi `code` trong trường `roleCode`. |
| A02 · `GET /admin/users` | Tìm cán bộ trong màn hình quản lý tài khoản. | `q` tìm theo tên đăng nhập hoặc họ tên. Có thể lọc theo `roleCode`, `status`. Mỗi dòng có ID, tên đăng nhập, họ tên, vai trò và trạng thái. |
| A03 · `GET /admin/users/{id}` | Mở hồ sơ hoặc điền sẵn form sửa cán bộ. | Trả chi tiết tài khoản, gồm cả `email`, `phone`, `lockedReason`, `createdAt` và `lastLoginAt`. |
| A04 · `POST /admin/users` | Tạo tài khoản cho cán bộ mới. | Gửi `username`, `initialPassword`, `fullName`, `roleCode` và tùy chọn `email`, `phone`. Mật khẩu ít nhất 8 ký tự, có cả chữ và số. Trả hồ sơ có trạng thái `ACTIVE`. |
| A05 · `PATCH /admin/users/{id}` | Đổi họ tên, vai trò hoặc thông tin liên hệ. | Gửi các trường cần sửa trong `fullName`, `roleCode`, `email`, `phone`. Hai trường liên hệ nhận `null` để xóa. Trả hồ sơ sau cập nhật. |
| A06 · `PATCH /admin/users/{id}/status` | Khóa hoặc kích hoạt lại tài khoản. | Khóa bằng `{"status":"LOCKED","reason":"Đã bàn giao công việc"}`. Kích hoạt bằng `{"status":"ACTIVE"}`. Trả hồ sơ với trạng thái mới và xóa lý do khóa khi kích hoạt lại. Khóa có hiệu lực ngay với phiên đang mở. Không thể tự khóa mình hay tự đổi vai trò (`409`). |
| `POST /admin/users/{id}/password-reset` | Đặt lại mật khẩu cho cán bộ quên mật khẩu. | Gửi `{"newPassword":"..."}` theo quy tắc của A04. Trả `204`, gỡ khóa tạm do nhập sai và kết thúc mọi phiên của tài khoản; khóa hành chính giữ nguyên. Không dùng cho chính mình (`409`). |

## 2. Căn hộ

| Mã và API | Dùng khi nào | Dữ liệu gửi và kết quả |
|---|---|---|
| A07 · `GET /apartments` | Tìm căn hộ và xem nhanh ai đại diện, căn có bao nhiêu nhân khẩu trong sổ hôm nay. | Lọc theo `code`, `floor`, `apartmentType`, `status`. Mỗi dòng có thông tin căn, `representativeName` và `residentCount`. |
| A08 · `GET /apartments/{id}` | Xem một căn hoặc mở form sửa. | Trả thông tin như A07, kèm ghi chú `notes` và ngày tạo `createdAt`. |
| A09 · `POST /apartments` | Khai báo căn hộ mới. | Gửi `code`, `floor` (1–30), `area` (30–250 m²), `apartmentType`; có thể thêm `status`, `notes`. Mặc định căn ở trạng thái `VACANT`, có 0 thành viên và chưa có đại diện. |
| A10 · `PATCH /apartments/{id}` | Sửa thông tin căn khi thay đổi diện tích, loại căn hoặc tình trạng sử dụng. | Gửi các trường cần sửa trong `code`, `floor`, `area`, `apartmentType`, `status`, `notes`. Trả hồ sơ căn sau cập nhật. Hóa đơn đã lập sử dụng diện tích lưu tại thời điểm lập. |

Các giá trị của `apartmentType` là `1PN`, `2PN`, `3PN`, `Penthouse`. Trạng thái sử dụng là `VACANT` (trống) hoặc `OCCUPIED` (đang sử dụng).

## 3. Sổ hộ và người đại diện

Một căn hộ có thể có nhiều sổ kế tiếp nhau. Người đại diện là người chịu trách nhiệm thanh toán của căn. Mở sổ sẽ ghi nhận đại diện đầu tiên; muốn ghi người đó vào danh sách thành viên, dùng thêm A20.

| Mã và API | Dùng khi nào | Dữ liệu gửi và kết quả |
|---|---|---|
| A11 · `GET /apartments/{id}/household-books` | Xem các sổ từng cấp cho một căn. | Dùng ID căn hộ. Trả danh sách phân trang có số sổ, ngày cấp, ngày đóng và `sourceBookId` nếu sổ được tạo do tách hộ. |
| A12 · `GET /household-books/{id}` | Trả lời “vào ngày này, sổ có những ai và ai là đại diện?”. | Dùng ID sổ và tùy chọn `asOf`, mặc định hôm nay. Trả thông tin sổ, ngày tra cứu, `representative` và danh sách `members` có hiệu lực. |
| A13 · `POST /apartments/{id}/household-books` | Mở sổ mới cho một căn. | Gửi `bookNo`, `issuedOn`, `representative`. Trả sổ mới tại ngày cấp, có đại diện và `members: []`. |
| A14 · `PATCH /household-books/{id}` | Chỉnh số sổ, ngày cấp hoặc đóng sổ. | Gửi `bookNo`, `issuedOn` hoặc `closedOn` theo việc cần làm. Ngày đóng phải sau ngày cấp. Cần xử lý thành viên còn hiệu lực trước khi đóng. Trả chi tiết sổ. |
| A15 · `GET /apartments/{id}/representatives` | Tra lịch sử người đại diện của một căn. | Bỏ qua `asOf` để xem toàn bộ lịch sử phân trang. Gửi `asOf` để lấy đại diện có hiệu lực vào ngày đó, kèm thông tin liên hệ và khoảng thời gian đại diện. |
| A16 · `POST /household-books/{id}/representative-changes` | Bàn giao vai trò đại diện từ một ngày xác định. | Gửi `effectiveDate`, `residentName`, `cccd`, `phone` và tùy chọn `note`. Có thể gửi `memberRelationships` để đổi quan hệ của thành viên trong cùng lần bàn giao. Trả đại diện mới. |
| A17 · `POST /household-books/{id}/splits` | Tách một nhóm thành viên sang **sổ mới** tại căn đích. | Gửi `targetApartmentId`, `bookNo`, `effectiveDate`, `representative` và ít nhất một phần tử trong `members`. Nếu đại diện chuyển đi và sổ nguồn còn người, gửi `replacementRepresentative`. Kết quả có ID hai sổ, căn đích, ngày hiệu lực và danh sách ID cư dân đã chuyển. |

Đối tượng `representative` và `replacementRepresentative` gồm `residentName`, `cccd`, `phone` và `note` tùy chọn. Mỗi phần tử trong `memberRelationships` của A16 hoặc `members` của A17 gồm `residentId` và `relationship`.

## 4. Hồ sơ cư dân

| Mã và API | Dùng khi nào | Dữ liệu gửi và kết quả |
|---|---|---|
| A18 · `GET /residents` | Tìm cư dân trước khi xem hồ sơ hoặc thêm người đã có hồ sơ vào sổ. | `q` tìm theo họ tên hoặc CCCD. Có thể lọc theo `apartmentId`, `householdBookId`, `residencyStatus`. Trả danh sách phân trang gồm thông tin cá nhân, căn hộ, quan hệ và trạng thái cư trú. |
| A19 · `GET /residents/{id}` | Xem hồ sơ đầy đủ của một người. | Trả căn hiện tại hoặc căn cuối cùng, `householdBookId`, số điện thoại, nghề nghiệp, ngày tạo và các trường tóm tắt của A18. |
| A20 · `POST /household-books/{id}/members` | Ghi một người vào sổ từ ngày đã chọn. | Gửi `fromDate`, `relationship`, `residencyStatus` (`PERMANENT` hoặc `TEMPORARY`) và **đúng một** trong hai trường `residentId` hoặc `newResident`. Trả `householdBookId`, bản ghi thành viên `member` và hồ sơ `resident`. |
| A21 · `PATCH /residents/{id}` | Sửa thông tin cá nhân hoặc liên hệ của cư dân. | Gửi các trường cần sửa trong `fullName`, `cccd`, `dob`, `gender`, `phone`, `occupation`. Có thể xóa điện thoại hoặc nghề nghiệp bằng `null`. Trả hồ sơ sau cập nhật. |

Trong A20, `newResident` cần `fullName`, `cccd` (chuỗi 12 chữ số), `dob` và `gender`; có thể thêm `phone`, `occupation`. Trường `relationship` nhận `HEAD`, `SPOUSE`, `CHILD`, `PARENT` hoặc `OTHER`.

## 5. Biến động và báo cáo cư trú

| Mã và API | Dùng khi nào | Dữ liệu gửi và kết quả |
|---|---|---|
| A22 · `POST /residents/{id}/residency-events` | Khai báo tạm trú, tạm vắng hoặc chuyển đi. | Gửi `eventType`, `fromDate`, `reason` và các trường theo loại biến động ở bảng dưới. Backend xác định căn nguồn. Kết quả có ID sự kiện, cư dân, căn nguồn, căn đích, thời gian và cán bộ ghi nhận. |
| A23 · `GET /residency-events` | Tra nhật ký biến động theo người, căn hoặc thời gian. | Lọc theo `residentId`, `apartmentId`, `eventType`, `fromDate`, `toDate`. Khoảng ngày lọc theo **ngày bắt đầu sự kiện**. `apartmentId` là căn nguồn được ghi trong sự kiện. Trả danh sách phân trang. |
| A24 · `PATCH /residency-events/{id}` | Ghi ngày kết thúc thực tế của đợt tạm trú hoặc tạm vắng. | Gửi `toDate` bằng hoặc sau `fromDate`. Dùng ID sự kiện nhận từ A22 hoặc A23. Trả sự kiện đã cập nhật. |
| A25 · `GET /residency-events/{id}/declaration` | Tải phiếu tạm trú hoặc tạm vắng để in. | Dùng ID sự kiện. `format=pdf` là mặc định. Trả file `application/pdf`; frontend đọc bằng `response.blob()`. |
| A26 · `GET /residency-reports/roster` | Chốt danh sách nhân khẩu tại một ngày và xuất danh sách ra Excel. | Lọc theo `apartmentId`, `residencyStatus`, `asOf` (mặc định hôm nay). `format=json` trả `asOf` và `rows` phân trang, mỗi dòng có các biến động liên quan đến ngày chốt. `format=xlsx` xuất toàn bộ kết quả khớp bộ lọc. |

| Trường hợp của A22 | Trường bổ sung |
|---|---|
| `TEMPORARY` (tạm trú) hoặc `ABSENT` (tạm vắng) | Có thể gửi `toDate` nếu đã biết ngày kết thúc. |
| `MOVE` sang căn khác trong tòa nhà | Gửi cả `destinationApartmentId` và `destinationRelationship`. Căn đích cần có sổ đang mở. |
| `MOVE` ra ngoài | Bỏ cả hai trường đích. Hồ sơ vẫn giữ căn cuối cùng để tra cứu. |

Với cả hai trường hợp `MOVE`, dùng `replacementRepresentative` khi người rời đi là đại diện và sổ nguồn còn thành viên cần người thay.

## Ví dụ sử dụng

- **Bàn giao một căn mới** · Tạo căn bằng A09 → lấy ID căn để mở sổ bằng A13 → lấy ID sổ để thêm từng thành viên bằng A20 → dùng A12 kiểm tra sổ sau khi nhập.
- **In phiếu tạm vắng** · Tìm người bằng A18 → dùng ID cư dân để ghi sự kiện `ABSENT` bằng A22 → dùng **ID sự kiện** để tải PDF bằng A25 → khi người đó trở về, cập nhật ngày kết thúc bằng A24.
- **Chốt danh sách cuối tháng** · Gọi `GET /api/v1/residency-reports/roster?asOf=2026-11-30&apartmentId=1` để xem danh sách. Thêm `&format=xlsx` vào cùng URL để tải Excel với đúng bộ lọc đó.
