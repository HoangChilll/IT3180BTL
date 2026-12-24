# Bug Report · Nhật ký lỗi BlueMoon

**Ngày đối chiếu 24/12/2026.** [Báo cáo thực thi](test-execution-report.md) ghi nhận **157/158 ca đạt** ở lần chạy đầu, UI-06 không đạt. Lần chạy lại sau khi sửa BUG-01 và BUG-41 đạt **159/159 ca**. Các phiếu từ BUG-02 trở đi tổng hợp những lỗi đã có bản sửa trong lịch sử `main` đến [`1cf4752`](https://github.com/HoangChilll/IT3180BTL/commit/1cf4752b87a54fe02492d41de959727da05cdc3d). Một commit có thể sửa nhiều lỗi độc lập.

| Trạng thái | Số phiếu | Căn cứ |
| --- | ---: | --- |
| Mở | 0 | Không còn phiếu mở |
| Đã sửa, có kiểm thử đạt | 16 | [Kết quả JUnit](evidence/backend-cases.tsv) cho BUG-02–15, [log chạy lại](evidence/chay-lai-sau-sua.txt) cho BUG-01 và BUG-41 |
| Đã sửa, chờ kiểm tra lại | 25 | Đã đối chiếu thay đổi trong Git. Chưa có bằng chứng kiểm tra đủ tình huống trong phiếu |

Mức ưu tiên đề xuất theo [kế hoạch kiểm thử](test-plan.md). **P0** dành cho lỗi chặn sử dụng, sai dữ liệu hoặc số tiền. **P1** dành cho lỗi thao tác, bộ lọc và trình bày. Ngày bên cạnh commit là ngày sửa trong tháng 12/2026. Các đường dẫn API bên dưới dùng tiền tố `/api/v1`.

<a id="bug-01"></a>

## BUG-01 · Bấm nhãn “Tên đăng nhập” không đưa con trỏ vào ô

**Đã sửa · P1 · [UI-06](ui-test-cases.md) · [`497e587`](https://github.com/HoangChilll/IT3180BTL/commit/497e587f7c36001a07adac08c13b097461860a50)**. Ghi nhận ngày 24/12/2026 trên Windows, Edge 159.0.4402.78, chế độ Mock, khung nhìn 390 × 844. [Phiếu gốc](https://github.com/HoangChilll/IT3180BTL/blob/5b817c8/docs/testing/bug-report.md) ghi phiên bản ứng dụng [`1cf4752`](https://github.com/HoangChilll/IT3180BTL/commit/1cf4752b87a54fe02492d41de959727da05cdc3d).

1. Mở `/login`, nhập `qa_demo` vào ô tên và `dummy` vào ô mật khẩu.
2. Đặt con trỏ trong ô mật khẩu, bấm vào chữ **Tên đăng nhập** phía trên ô tên.
3. Kiểm tra `document.activeElement` ngay sau khi bấm.

**Mong đợi** người dùng có thể gõ vào ô tên ngay. **Thực tế** trong lần chạy đã lưu, [UI-06](evidence/run.txt#L7) ghi `usernameFocused=false`, `activeTag=BODY`. Người dùng vẫn có thể bấm trực tiếp vào ô. Xem [ảnh trước](evidence/05.png), [ảnh sau](evidence/06.png) và [kịch bản](smoke.cjs#L60-L68).

**Nguyên nhân** hai nhãn đứng ngoài ô nhập và thiếu liên kết `htmlFor` với `id`. **Cách sửa** liên kết từng cặp nhãn và ô. Chạy lại UI-06 trên Chrome, khung nhìn 390 × 844, ghi `usernameFocused=true`, `activeTag=INPUT` ([log](evidence/chay-lai-sau-sua.txt)).

<a id="bug-41"></a>

## BUG-41 · Nhiều quầy cùng lập phiếu thu thì nhiều yêu cầu trả lỗi 500

**Đã sửa · P0 · BE-12 · [`6d6f18a`](https://github.com/HoangChilll/IT3180BTL/commit/6d6f18aca8467f6b2f022fe9bd693bd6ab83fe02)**. Phát hiện ngày 24/12/2026 khi đo tải trên commit `e391d6d`.

1. Tạo 1.000 căn và lập hóa đơn kỳ 12/2026.
2. Cho 10 phiên thủ quỹ cùng lập phiếu, tổng cộng 500 phiếu, mỗi phiếu một căn khác nhau.

**Mong đợi** cả 500 yêu cầu trả 201. **Thực tế** 386 yêu cầu trả 500, log ghi `CannotAcquireLockException`. Giao dịch bị hủy trọn nên số tiền không sai, nhưng thủ quỹ phải thu lại.

**Nguyên nhân** `INSERT IGNORE` vào `receipt_sequences` chỉ giữ khóa chia sẻ khi dòng đã có. Hai giao dịch cùng xin khóa ghi ở bước sau nên deadlock. **Cách sửa** dùng `INSERT … ON DUPLICATE KEY UPDATE` để giữ khóa ghi ngay từ đầu. Đo lại cùng điều kiện: 500/500 trả 201, p95 là 267 ms, số phiếu không trùng, tiền không lệch. Test `countersIssueReceiptsAtTheSameTimeWithoutDeadlock` không đạt trên mã cũ và đạt trên mã mới.

## Đã sửa, có kiểm thử đạt

Các phương thức dưới đây có kết quả `PASS` trong [danh sách Surefire](evidence/backend-cases.tsv). Mã BE trỏ đến [lớp kiểm thử](backend-test-cases.md). Với BE-06 và BE-09, kết quả chỉ xác nhận hành vi ở tầng controller dùng dịch vụ giả lập.

| Phiếu | Thao tác và lỗi trước khi sửa | Kết quả mong đợi đã được kiểm tra | Commit sửa | Ca hồi quy |
| --- | --- | --- | --- | --- |
| BUG-02 · P0 | Sửa CCCD của người đại diện rồi chuyển đi. Hồ sơ mới không còn khớp với nhiệm kỳ cũ. | Sau sửa, cư dân vẫn là đại diện. Khi chuyển đi và có người thay, nhiệm kỳ cũ kết thúc. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-05 · `correctingCccdKeepsResidentAsRepresentative`, `movingRepresentativeAfterCccdCorrectionEndsOldTerm` |
| BUG-03 · P0 | Tạo hoặc kéo dài đợt tạm vắng để trùng một ngày với đợt khác của cùng người tại cùng căn. Hệ thống cho lưu. | Trùng ngày trả 400. Đợt cũ kết thúc 05/02 thì đợt mới được bắt đầu 06/02. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-05 · `rejectsOverlappingAbsencesButAllowsAdjacentOnes` |
| BUG-04 · P0 | Chuyển cư dân sang căn trống rồi chuyển người cuối cùng ra khỏi căn cũ. Trạng thái căn không đổi theo số người ở. | Căn có người chuyển thành `OCCUPIED`. Căn cũ chỉ chuyển thành `VACANT` khi hết người. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-05 · `apartmentStatusFollowsOccupants` |
| BUG-05 · P1 | Nhập mã căn hoặc số sổ hộ có khoảng trắng đầu và cuối. Giá trị lưu còn khoảng trắng. | Mã căn và số sổ lưu đúng phần nội dung đã bỏ khoảng trắng hai đầu. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-05 · `trimsApartmentCodeAndBookNumber` |
| BUG-06 · P1 | In phiếu khai báo cư trú. Bản in hiện ID cán bộ dù có tên người ghi nhận. | Phiếu hiển thị họ tên cán bộ. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-05 · `declarationPrintsStaffName` |
| BUG-07 · P0 | Mô phỏng hết thời gian chờ khóa khi sửa hóa đơn thu hộ hoặc trùng biển số khi thêm xe. API có thể trả 500. | Trả 409 với `CONCURRENT_UPDATE` hoặc `LICENSE_PLATE_EXISTS` tương ứng. | [`c542ddb`](https://github.com/HoangChilll/IT3180BTL/commit/c542ddb1a1198c8132a49afd9e1471b90615fabd) (10/12) | BE-06 · `lockTimeoutFromEntityManagerIsConcurrentUpdate`, `untranslatedDuplicateKeyMapsToSpecificCode` |
| BUG-08 · P1 | Phân trang với `page=2147483647`, `size=100`. Vị trí bắt đầu vượt giới hạn số nguyên của truy vấn. | Vị trí bắt đầu không vượt `Integer.MAX_VALUE`. | [`c542ddb`](https://github.com/HoangChilll/IT3180BTL/commit/c542ddb1a1198c8132a49afd9e1471b90615fabd) (10/12) | BE-06 · `hugePageNumberDoesNotOverflowOffset` |
| BUG-09 · P0 | Lập phiếu rồi dùng lại khóa với số tiền khác hoặc thu vượt dư nợ. Sau khi ghép nhánh, lỗi nghiệp vụ bị trả thành 500. | Phân biệt `IDEMPOTENCY_CONFLICT` và `OVERPAYMENT`. | [`34bcfb3`](https://github.com/HoangChilll/IT3180BTL/commit/34bcfb37f7e4e649d8b9d297e41447458c103016) (10/12) | BE-08 · `rejectsIdempotencyConflictAndOverpayment` |
| BUG-10 · P0 | Lọc phiếu riêng ngày 20 và 21/12/2026. Phiếu lúc 00:00 ngày 21 giờ Việt Nam xuất hiện ở cả hai ngày. | Ngày 20 có 0 phiếu, ngày 21 có đúng 1 phiếu trong bộ dữ liệu thử. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-08 · `receiptAtMidnightBelongsToOneDayAndPrintsVietnameseLabels` |
| BUG-11 · P1 | Tải PDF phiếu tiền mặt. Phương thức thanh toán hiển thị mã `CASH`. | Bản in ghi “Tiền mặt”. | [`5b67d1d`](https://github.com/HoangChilll/IT3180BTL/commit/5b67d1db04b365cf5690193fe2a9da1d5cb09383) (23/12) | BE-08 · `receiptAtMidnightBelongsToOneDayAndPrintsVietnameseLabels` |
| BUG-12 · P1 | Tra phiếu hoặc báo cáo thu với ngày hay kỳ bắt đầu sau mốc kết thúc. API không từ chối khoảng đảo ngược. | C03 trả 400 `INVALID_DATE_RANGE`, C06 trả 400 `INVALID_PERIOD_RANGE`. | [`dde08a4`](https://github.com/HoangChilll/IT3180BTL/commit/dde08a4205eacf7c1f633a9983ef208839da3bfd) (23/12), [`e92fd21`](https://github.com/HoangChilll/IT3180BTL/commit/e92fd21a41f2d6a90ee769e87c6cb1d9b7d5d47b) (11/12) | BE-08 · `rejectsInvalidDateRangeAndPeriodRange` |
| BUG-13 · P1 | Gọi báo cáo thu với `format=csv`. API bỏ qua định dạng sai. | Trả 400 `INVALID_FORMAT` trước khi gọi dịch vụ báo cáo. | [`07f7c5b`](https://github.com/HoangChilll/IT3180BTL/commit/07f7c5b85ce9b7b6657542b2e107e7b57ad5b464) (11/12) | BE-09 · `collectionsReportRejectsUnsupportedFormat` |
| BUG-14 · P0 | Xuất XLSX công nợ C07 khi dữ liệu có nhiều trang. Truy vấn xuất tệp chỉ lấy trang đang xem. | JSON vẫn phân trang, truy vấn tạo XLSX lấy toàn bộ các dòng khớp bộ lọc. | [`e92fd21`](https://github.com/HoangChilll/IT3180BTL/commit/e92fd21a41f2d6a90ee769e87c6cb1d9b7d5d47b) (11/12) | BE-09 · `apartmentBalancesUsesPagedQueryForJsonAndUnpagedForXlsxExport` |
| BUG-15 · P1 | Xuất PDF có tiếng Việt và bảng dài. Chữ có dấu thành dấu hỏi, nội dung cuối bảng bị cắt. | Đọc lại được tiếng Việt và bảng dài tự sang trang. | [`e92fd21`](https://github.com/HoangChilll/IT3180BTL/commit/e92fd21a41f2d6a90ee769e87c6cb1d9b7d5d47b) (11/12) | BE-11 · `linePdfKeepsVietnamese`, `tablePdfKeepsVietnameseAndSpillsOntoMorePages` |

## Đã sửa, chờ kiểm tra lại

Các bước dưới đây được dựng lại từ thay đổi trong commit. Mã UI và BE chỉ luồng gần nhất để mở rộng khi chạy hồi quy. Dùng dữ liệu thử riêng theo [hướng dẫn](evidence.md), giữ các tham số khác hợp lệ và kiểm tra cả dữ liệu đã lưu sau thao tác.

### Triển khai, tài khoản và giao diện

| Phiếu | Điều kiện và lỗi trước khi sửa | Tiêu chí kiểm tra lại | Commit sửa |
| --- | --- | --- | --- |
| BUG-16 · P0 | Docker · Khởi tạo lại backend để IP thay đổi trong khi nginx vẫn chạy. Giao diện gọi `/api/` nhận 502 vì nginx giữ IP cũ. | Sau khi backend sẵn sàng và DNS cập nhật, gọi `/api/v1/health` qua nginx được `UP` mà không cần khởi động lại UI. | [`12240be`](https://github.com/HoangChilll/IT3180BTL/commit/12240bee004a49b4b09f89713805f38da867251d) (11/12) |
| BUG-17 · P0 | UI-08 · Bật seed trên DB mẫu cũ có `demo.admin` nhưng thiếu `admin.quan`. Script bỏ qua vì bảng người dùng đã có dữ liệu. | Bổ sung đúng các tài khoản mẫu còn thiếu. Chạy lần hai không tạo trùng, các tài khoản có sẵn giữ nguyên. | [`43ccf28`](https://github.com/HoangChilll/IT3180BTL/commit/43ccf288fc1afac2bb209dfaaf07b356f0bf741a) (23/12) |
| BUG-18 · P0 | UI-11 · Chọn cán bộ dân cư trên UI Live. UI dùng `RESIDENCY_OFFICER` khác mã vai trò của backend. | Đăng nhập với vai trò `RESIDENT_OFFICER`, kiểm tra nhãn “Cán bộ dân cư” và mở sổ hộ. | [`8bc3af6`](https://github.com/HoangChilll/IT3180BTL/commit/8bc3af6e6668db42dc09a0c2ce9a728f7781e00c) (11/12) |
| BUG-19 · P0 | BE-04 · Mở khóa cán bộ đang có số lần đăng nhập sai và hạn khóa tạm. Trạng thái đổi sang `ACTIVE` nhưng vẫn còn hạn khóa. | Kiểm tra `failedAttempts=0`, `lockedUntil=null` và đăng nhập được ngay với thông tin hợp lệ. | [`164f4a3`](https://github.com/HoangChilll/IT3180BTL/commit/164f4a3647bb397e47f99245015fb39a491c6b44) (11/12) |
| BUG-20 · P1 | BE-04 · Khóa tài khoản với lý do dài 256 ký tự. DB trả lỗi chung vì cột chỉ chứa 255 ký tự. | Thử lần lượt 256 và 255 ký tự. Từ chối chuỗi quá dài trước khi ghi DB, chấp nhận chuỗi đúng giới hạn. | [`164f4a3`](https://github.com/HoangChilll/IT3180BTL/commit/164f4a3647bb397e47f99245015fb39a491c6b44) (11/12) |
| BUG-21 · P0 | UI-12, UI-15 · Mở bảng kê và báo cáo đóng góp trên DB không có căn ID 101 hoặc đợt ID 801. UI dùng sẵn các ID mẫu. | Chỉ tra bảng kê khi đã chọn căn. Đợt đóng góp phải thuộc dữ liệu hiện có. Đối chiếu ID gửi đi với mục trên màn hình. | [`2db4b06`](https://github.com/HoangChilll/IT3180BTL/commit/2db4b0673cfc48243c9afad4fde56c221798614f) (23/12) |
| BUG-22 · P1 | UI-11, UI-14 · Chuẩn bị 101 căn và 101 cư dân. Khi tách sổ, thêm thành viên hoặc lọc phiếu, danh sách chỉ có trang đầu. | Tìm và chọn được căn hoặc cư dân thứ 101, kiểm tra đúng ID sau khi chọn. | [`2db4b06`](https://github.com/HoangChilll/IT3180BTL/commit/2db4b0673cfc48243c9afad4fde56c221798614f) (23/12) |
| BUG-23 · P0 | UI-13–14 · Cho `POST /receipts` thành công rồi mô phỏng lỗi tải PDF. UI báo thu tiền thất bại, dễ khiến thủ quỹ thu lại. | Hiện số phiếu và cảnh báo tải PDF. Tra cứu, in lại đúng phiếu và xác nhận chỉ có một giao dịch, số dư chỉ giảm một lần. | [`2db4b06`](https://github.com/HoangChilll/IT3180BTL/commit/2db4b0673cfc48243c9afad4fde56c221798614f) (23/12) |

### Căn hộ, hóa đơn và thu tiền

| Phiếu | Điều kiện và lỗi trước khi sửa | Tiêu chí kiểm tra lại | Commit sửa |
| --- | --- | --- | --- |
| BUG-24 · P0 | BE-05 · Lùi ngày cấp sổ từ 10/12 về 01/12. Các ngày bổ sung có thể thiếu đại diện hoặc chồng lên sổ khác. | Nếu không có xung đột, đại diện đầu tiên có hiệu lực từ 01/12. Từ chối ngày cấp trùng thời gian của sổ khác hoặc từ ngày đóng trở đi. | [`164f4a3`](https://github.com/HoangChilll/IT3180BTL/commit/164f4a3647bb397e47f99245015fb39a491c6b44) (11/12) |
| BUG-25 · P0 | V2-B04, B07 · Cho xe ngừng gửi trọn một tháng rồi đăng ký lại. Giữ ngày đăng ký cũ khiến xe có thể bị tính phí cả tháng đã ngừng. | Kiểm tra ngày đăng ký mới là ngày gửi lại. Lập hóa đơn cho tháng ngừng gửi và xác nhận không có phí của xe đó. | [`c542ddb`](https://github.com/HoangChilll/IT3180BTL/commit/c542ddb1a1198c8132a49afd9e1471b90615fabd) (10/12) |
| BUG-26 · P0 | C01 · Biên dịch bản trước sửa. Hai dòng công nợ hóa đơn và thu hộ truyền enum vào trường `String status` của `DebtLineDto`. | Backend biên dịch được. Tra căn có cả hai loại nợ và đối chiếu chuỗi trạng thái từng dòng với hóa đơn nguồn. | [`1fd6fa0`](https://github.com/HoangChilll/IT3180BTL/commit/1fd6fa02ead26a8af2f739c4c91111d4d8090bbd) (10/12) |
| BUG-27 · P1 | C01 · Tra `GET /debts` với `apartmentCode=" P501 "`. API tìm nguyên chuỗi nên bỏ sót căn P501. | Kết quả khớp mã `P501`. Nếu chỉ có khoảng trắng, trả 400 `INVALID_APARTMENT_CODE`. | [`c0b2d0b`](https://github.com/HoangChilll/IT3180BTL/commit/c0b2d0bf5ee2ea543fed55b852206d1fd77dfd25) (23/12) |
| BUG-28 · P0 | BE-07 · Lập phiếu thiếu tên thủ quỹ. Phiếu có thể ghi “System Cashier” dù cán bộ có tên trong DB. | Đăng nhập bằng thủ quỹ, lập phiếu, kiểm tra tên trên phiếu và bản PDF khớp tài khoản trong phiên. | [`13553df`](https://github.com/HoangChilll/IT3180BTL/commit/13553df3accd6482672826b627ae6e0b675db3f1) (11/12), [`e2cd94e`](https://github.com/HoangChilll/IT3180BTL/commit/e2cd94e256c54c43aa461819e1dcddb4c42aca4e) (23/12) |
| BUG-29 · P0 | C02 · Gửi `Idempotency-Key` là UUID có chữ A–F viết hoa. Khóa qua bước kiểm tra nhưng vi phạm ràng buộc DB. | Trả 400 `INVALID_IDEMPOTENCY_KEY`, không sinh phiếu, không đổi dư nợ. | [`e92fd21`](https://github.com/HoangChilll/IT3180BTL/commit/e92fd21a41f2d6a90ee769e87c6cb1d9b7d5d47b) (11/12) |
| BUG-30 · P0 | C02 · Thu khoản `DONATION` của đợt đang mở nhưng chưa đến ngày bắt đầu hoặc đã quá ngày kết thúc. API vẫn cho thu. | Cả hai trường hợp trả 409 `CAMPAIGN_NOT_IN_PERIOD`, không ghi phiếu. | [`e92fd21`](https://github.com/HoangChilll/IT3180BTL/commit/e92fd21a41f2d6a90ee769e87c6cb1d9b7d5d47b) (11/12) |
| BUG-31 · P0 | C02, C06 · Mô phỏng thu lúc 23:59:59.600 ngày cuối tháng. MySQL có thể làm tròn sang tháng sau, lệch số phiếu và báo cáo. | Giờ thu trên API và DB cùng chỉ 23:59:59 theo giờ Việt Nam. Tháng trong số phiếu và báo cáo trùng tháng thu. | [`9d203da`](https://github.com/HoangChilll/IT3180BTL/commit/9d203da89dc7ab59e79d60b696262085efd593fc) (11/12) |
| BUG-32 · P1 | C03 · Tìm phiếu đã có bằng `receiptNo` có khoảng trắng hai đầu. Kết quả có thể rỗng. | Trả đúng phiếu như khi nhập mã sạch. Chuỗi toàn khoảng trắng tương đương bỏ lọc mã. | [`dde08a4`](https://github.com/HoangChilll/IT3180BTL/commit/dde08a4205eacf7c1f633a9983ef208839da3bfd) (23/12) |
| BUG-33 · P1 | C04 · Gọi `GET /receipts/0` hoặc `GET /receipts/-1`. API tra cứu cả ID không hợp lệ. | Cả hai trả 400 `INVALID_RECEIPT_ID`. ID dương chưa tồn tại trả 404. | [`85dc43f`](https://github.com/HoangChilll/IT3180BTL/commit/85dc43fda65c600a61ac38f72863625efd4a6a44) (23/12) |

### Báo cáo và kiểm tra tham số

| Phiếu | Điều kiện và lỗi trước khi sửa | Tiêu chí kiểm tra lại | Commit sửa |
| --- | --- | --- | --- |
| BUG-34 · P0 | C06 · Có phiếu tháng 3, xem theo quý từ tháng 1 đến hết tháng 2. Tổng quý có thể cộng cả tiền tháng 3. | Tổng thực thu bằng tổng tháng 1 và 2, loại mọi phiếu sau `toPeriod`. | [`e92fd21`](https://github.com/HoangChilll/IT3180BTL/commit/e92fd21a41f2d6a90ee769e87c6cb1d9b7d5d47b) (11/12) |
| BUG-35 · P1 | C06 · Yêu cầu từ 01/2016 đến 01/2026. API nhận 121 tháng vì bỏ sót một đầu mốc. | Chấp nhận đến 12/2025 (120 tháng). Kéo dài thêm một tháng trả 400 `INVALID_PERIOD_RANGE`. | [`12240be`](https://github.com/HoangChilll/IT3180BTL/commit/12240bee004a49b4b09f89713805f38da867251d) (11/12) |
| BUG-36 · P1 | C06 · `groupBy=" QUARTER "` bị từ chối dù giá trị nhóm theo quý hợp lệ. | Các nhóm và tổng tiền khớp `groupBy=quarter`. | [`f5a41c8`](https://github.com/HoangChilll/IT3180BTL/commit/f5a41c8b3529da38ec48c47b25e5b3d0f6b1344f) (23/12) |
| BUG-37 · P1 | C07 · `status=" unpaid "` bị từ chối khi lọc công nợ. | Danh sách căn và tổng số dòng khớp `status=UNPAID`. | [`e523239`](https://github.com/HoangChilll/IT3180BTL/commit/e5232399480341f209c6f2b888fc2145d23fee30) (23/12) |
| BUG-38 · P1 | C08 · `audience=" BULLETIN "` bị từ chối khi lập báo cáo đóng góp. | Kết quả khớp `audience=bulletin`, không hiển thị tên người chưa đồng ý công khai. | [`b63f607`](https://github.com/HoangChilll/IT3180BTL/commit/b63f60735cc18c293d3bf8a7ca9438f4095cbadb) (23/12) |
| BUG-39 · P1 | A07 · Gọi `GET /apartments?size=150` trên bộ dữ liệu 150 căn. API cho phép trang vượt 100 dòng. | Trang đầu tối đa 100 dòng, trang kế tiếp lấy được 50 dòng còn lại. | [`07f7c5b`](https://github.com/HoangChilll/IT3180BTL/commit/07f7c5b85ce9b7b6657542b2e107e7b57ad5b464) (11/12) |
| BUG-40 · P1 | C03 · Gọi `GET /receipts?page=abc`. Phản hồi có thể lộ chi tiết lỗi chuyển kiểu nội bộ. | Trả 400 `BAD_REQUEST` với thông báo về tham số `page`, không kèm tên lớp hay nội dung ngoại lệ Java. | [`07f7c5b`](https://github.com/HoangChilll/IT3180BTL/commit/07f7c5b85ce9b7b6657542b2e107e7b57ad5b464) (11/12) |

## Mẫu ghi nhận lỗi mới

Sao chép biểu mẫu cho từng vấn đề. Gắn mã [ca UI](ui-test-cases.md) hoặc [nhóm backend](backend-test-cases.md) kèm tên phương thức JUnit để người xác minh tìm đúng kịch bản.

| Trường | Thông tin cần điền |
| --- | --- |
| Mã và tiêu đề | BUG-… · thao tác, kết quả bất thường và màn hình hoặc API |
| Liên kết | Mã UI / BE, issue, commit phát hiện, ngày, người ghi nhận |
| Phân hệ | Đăng nhập, cán bộ, cư trú, phí, thu tiền, báo cáo hoặc xuất tệp |
| Thành phần | UI Mock, UI Live, API, cơ sở dữ liệu hoặc nhiều thành phần |
| Môi trường | Trình duyệt và kích thước cửa sổ, phiên bản backend, MySQL, múi giờ |
| Tác động và ưu tiên | Vai trò bị ảnh hưởng, số bản ghi hoặc số tiền liên quan, có cách thao tác tạm hay không |
| Trạng thái | Mới ghi nhận → Đang xử lý → Chờ kiểm tra lại → Đã đóng hoặc Mở lại |

### Tái hiện

1. Ghi vai trò, trạng thái phiên, dữ liệu ban đầu và điều kiện để bắt đầu lại từ cùng trạng thái.
2. Liệt kê từng lần bấm hoặc từng yêu cầu HTTP theo thứ tự, kèm tham số và dữ liệu thử.
3. Ghi riêng **kết quả mong đợi** và **kết quả thực tế**. Nêu số lần tái hiện trên tổng số lần thử.

### Bằng chứng theo thành phần

| Thành phần | Đính kèm |
| --- | --- |
| Giao diện | URL, bộ lọc, ảnh trước và sau thao tác, thông báo hiển thị |
| Backend | Phương thức HTTP, đường dẫn, dữ liệu gửi đã ẩn thông tin nhạy cảm, mã HTTP, mã nghiệp vụ, thời điểm và log liên quan |
| MySQL và tích hợp | Mã căn thử, kỳ, mã phiếu, số dòng, trạng thái và số dư trước/sau. Kiểm tra phiếu đã tồn tại trước khi gửi lại yêu cầu thu tiền |

Không đính kèm mật khẩu, cookie, token hoặc thông tin thật của cư dân. Xem [cách lưu bằng chứng](evidence.md).

### Xác minh bản sửa

- [ ] Ghi commit sửa, người kiểm tra và ngày kiểm tra.
- [ ] Tái hiện lại trên cùng điều kiện, ghi kết quả và liên kết bằng chứng mới.
- [ ] Chạy các mục liên quan trong [checklist hồi quy](regression-checklist.md), bao gồm cả UI và API nếu chung một luồng.
- [ ] Xác nhận dữ liệu sau kiểm thử, đóng hoặc mở lại phiếu kèm lý do.
