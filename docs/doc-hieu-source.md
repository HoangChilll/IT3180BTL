# Đọc hiểu source code BlueMoon

Tài liệu này giải thích code **chạy như thế nào** và **vì sao viết như vậy**. Nếu chỉ cần tra một chức năng nằm ở file nào, dùng [Bản đồ code](ban-do-code.md).

Nên đọc phần 1 đến 3 trước, sau đó chọn luồng mình quan tâm ở phần 4 và mở file code song song.

- [1. Hệ thống làm gì](#1-hệ-thống-làm-gì)
- [2. Dữ liệu liên hệ với nhau ra sao](#2-dữ-liệu-liên-hệ-với-nhau-ra-sao)
- [3. Một yêu cầu đi qua code thế nào](#3-một-yêu-cầu-đi-qua-code-thế-nào)
- [4. Năm luồng quan trọng](#4-năm-luồng-quan-trọng)
- [5. Các kỹ thuật lặp lại trong code](#5-các-kỹ-thuật-lặp-lại-trong-code)
- [6. Cú pháp dễ gây bối rối](#6-cú-pháp-dễ-gây-bối-rối)
- [7. Tự lần theo code khi hệ thống đang chạy](#7-tự-lần-theo-code-khi-hệ-thống-đang-chạy)
- [8. Câu hỏi tự kiểm tra](#8-câu-hỏi-tự-kiểm-tra)

## 1. Hệ thống làm gì

Ban quản trị dùng BlueMoon theo một vòng lặp hằng tháng:

```mermaid
flowchart LR
    A[Khai báo căn hộ<br/>sổ hộ, cư dân, xe] --> B[Đặt đơn giá]
    B --> C[Lập hóa đơn<br/>cho cả tòa nhà]
    C --> D[Thu tiền<br/>in phiếu thu]
    D --> E[Báo cáo<br/>công nợ, thực thu]
    E --> C
```

Bốn vai trò: Trưởng Ban quản trị (`ADMIN`) làm được mọi việc; Kế toán (`ACCOUNTANT`) lo đơn giá, hóa đơn, báo cáo; Thủ quỹ (`CASHIER`) thu tiền; Cán bộ dân cư (`RESIDENT_OFFICER`) quản lý sổ hộ và cư dân.

Hệ thống gồm ba phần chạy riêng: **giao diện** React trong trình duyệt, **backend** Spring Boot và **MySQL**. Giao diện không bao giờ chạm vào MySQL, nó chỉ gọi API có tiền tố `/api/v1`.

## 2. Dữ liệu liên hệ với nhau ra sao

Có 17 bảng, chia hai nhóm. Hiểu hai sơ đồ này là hiểu nửa hệ thống.

### Dân cư

```mermaid
erDiagram
    APARTMENTS ||--o{ HOUSEHOLD_BOOKS : "có các sổ nối tiếp nhau"
    HOUSEHOLD_BOOKS ||--o{ HOUSEHOLD_MEMBERSHIPS : "gồm các thành viên"
    RESIDENTS ||--o{ HOUSEHOLD_MEMBERSHIPS : "từng ở các sổ"
    APARTMENTS ||--o{ REPRESENTATIVE_HISTORY : "người đại diện theo thời kỳ"
    RESIDENTS ||--o{ RESIDENCY_EVENTS : "tạm trú, tạm vắng, chuyển đi"
```

- **Sổ hộ** (`household_books`) thuộc một căn hộ. Mỗi căn có tối đa một sổ đang mở.
- **Thành viên** (`household_memberships`) nối cư dân với sổ, kèm ngày vào và ngày ra. Một người chỉ ở một sổ tại một thời điểm.
- **Người đại diện** (`representative_history`) là người chịu trách nhiệm đóng tiền. Bảng này lưu họ tên và CCCD trực tiếp, không trỏ tới bảng cư dân, vì đại diện có thể không ở trong căn.

Điểm cần nhớ: **không ghi đè lịch sử**. Khi ai đó rời sổ, code điền ngày ra rồi thêm dòng mới, không xóa dòng cũ. Nhờ vậy có thể hỏi "ngày 15/11 căn này có những ai".

Khoảng thời gian ở sổ và làm đại diện **tính ngày đầu, không tính ngày cuối**: người có ngày ra 10/12 thì từ ngày 10/12 không còn trong sổ.

### Tiền

```mermaid
erDiagram
    APARTMENTS ||--o{ FEE_INVOICES : "mỗi kỳ một hóa đơn mỗi loại"
    FEE_INVOICES ||--|{ FEE_INVOICE_LINES : "các dòng tính tiền"
    FEE_RATES ||--o{ FEE_INVOICE_LINES : "đơn giá đã dùng"
    APARTMENTS ||--o{ UTILITY_BILLS : "điện, nước, Internet"
    RECEIPTS ||--|{ RECEIPT_ITEMS : "các khoản thu"
    FEE_INVOICES |o--o{ RECEIPT_ITEMS : "trả cho"
    UTILITY_BILLS |o--o{ RECEIPT_ITEMS : "trả cho"
    DONATION_CAMPAIGNS |o--o{ RECEIPT_ITEMS : "góp cho"
```

- **Hóa đơn** là số tiền *phải* thu. **Phiếu thu** là số tiền *đã* thu.
- Một phiếu thu có nhiều dòng, mỗi dòng trả cho đúng một nguồn: hóa đơn phí (`INVOICE`), hóa đơn thu hộ (`UTILITY`) hoặc đợt đóng góp (`DONATION`).
- Hóa đơn giữ `paid_amount` (đã nộp). Cột `status` do **MySQL tự tính** từ `amount` và `paid_amount`, nên trong Java không có dòng nào gán trạng thái này.

## 3. Một yêu cầu đi qua code thế nào

Lấy ví dụ đơn giản nhất: mở trang chi tiết căn hộ số 1.

```mermaid
sequenceDiagram
    participant P as ApartmentDetailPage
    participant A as residencyApi
    participant S as Spring Security
    participant C as ApartmentController
    participant V as ApartmentService
    participant R as Repository
    P->>A: getApartmentDetail(1)
    A->>S: GET /api/v1/apartments/1 kèm cookie phiên
    S->>S: Còn phiên không, vai trò có quyền không
    S->>C: getApartment(1)
    C->>V: getApartment(1)
    V->>R: đọc căn hộ, đại diện, số người
    R-->>V: entity
    V-->>C: ApartmentResponse
    C-->>P: JSON
```

| Bước | File | Việc xảy ra |
| --- | --- | --- |
| 1 | [`ApartmentDetailPage.tsx`](../ui/src/features/residency/ApartmentDetailPage.tsx) | `useQuery` gọi hàm API và giữ kết quả trong cache |
| 2 | [`features/residency/api.ts`](../ui/src/features/residency/api.ts) | Chọn backend thật (`api.live.ts`) hay dữ liệu mẫu (`api.mock.ts`) |
| 3 | [`SecurityConfig.java`](../backend/src/main/java/congnghephanmem/backend/security/SecurityConfig.java) | Chặn nếu chưa đăng nhập (`401`) hoặc sai vai trò (`403`) |
| 4 | [`ApartmentController.java`](../backend/src/main/java/congnghephanmem/backend/residency/ApartmentController.java) | Đổi HTTP thành lời gọi hàm Java |
| 5 | [`ApartmentService.java`](../backend/src/main/java/congnghephanmem/backend/residency/ApartmentService.java) | Nghiệp vụ, trong một giao dịch |
| 6 | [`ApartmentRepository.java`](../backend/src/main/java/congnghephanmem/backend/repository/ApartmentRepository.java) | Truy vấn MySQL |

Service trả về **DTO** (`ApartmentResponse`), không trả entity. Entity phản ánh bảng, DTO phản ánh những gì client được thấy, nên cột nhạy cảm như `password_hash` không lọt ra ngoài.

**Khi có lỗi,** service ném `ApiException` với mã HTTP, mã lỗi và câu thông báo. [`ApiExceptionHandler`](../backend/src/main/java/congnghephanmem/backend/common/error/ApiExceptionHandler.java) đổi nó thành JSON `{code, message, statusCode}`. Ở giao diện, [`lib/axios.ts`](../ui/src/lib/axios.ts) đọc JSON này và hiện thông báo. Vì vậy trong controller không có `try/catch`.

## 4. Năm luồng quan trọng

### 4.1 Đăng nhập và kiểm tra quyền

Đọc: [`AuthController.login`](../backend/src/main/java/congnghephanmem/backend/staff/AuthController.java) → [`AuthService.authenticate`](../backend/src/main/java/congnghephanmem/backend/staff/AuthService.java) → [`StaffSessionFilter`](../backend/src/main/java/congnghephanmem/backend/security/StaffSessionFilter.java) → [`SecurityConfig`](../backend/src/main/java/congnghephanmem/backend/security/SecurityConfig.java).

`authenticate` làm lần lượt:

1. Tìm và **khóa dòng** của người dùng, để hai lần đăng nhập đồng thời không đếm sai số lần nhập sai.
2. Tài khoản bị quản trị khóa (`LOCKED`) thì từ chối.
3. Đang bị khóa tạm (`lockedUntil`) thì từ chối kèm số phút còn lại; hết hạn thì xóa bộ đếm.
4. Mật khẩu sai thì tăng bộ đếm; lần thứ 5 khóa tạm 15 phút.
5. Mật khẩu đúng thì xóa bộ đếm và ghi giờ đăng nhập.

Đăng nhập xong, máy chủ giữ phiên, trình duyệt chỉ giữ cookie `BLUEMOON_SESSION`. Từ đó **mỗi yêu cầu** đều qua hai cửa:

- `StaffSessionFilter` đọc lại người dùng từ bảng `users`. Tài khoản bị khóa hoặc mật khẩu đã đổi thì phiên bị hủy ngay, không phải chờ hết hạn.
- `SecurityConfig` so đường dẫn với vai trò. Dòng cuối là `.anyRequest().denyAll()`: API quên khai báo quyền thì bị chặn, không bị hở.

**Chỗ dễ hiểu sai.** `AuthService` có `noRollbackFor = ApiException.class`. Bình thường, ném lỗi thì mọi thay đổi trong giao dịch bị hủy. Ở đây bộ đếm nhập sai phải được lưu dù yêu cầu trả lỗi, nếu không sẽ không bao giờ đếm tới 5.

`permissions.ts` ở giao diện chỉ để ẩn menu và nút. Người dùng có thể sửa code trong trình duyệt, nên việc chặn thật luôn ở backend.

### 4.2 Lập hóa đơn cho cả tòa nhà

Đọc: [`InvoiceService.generateInvoices`](../backend/src/main/java/congnghephanmem/backend/billing/InvoiceService.java).

```mermaid
flowchart TD
    A[Khóa tất cả căn hộ theo thứ tự id] --> B[Đọc hóa đơn đã có của kỳ]
    B --> C[Đếm xe gửi trong kỳ theo căn]
    C --> D{Với từng căn<br/>và từng loại phí}
    D -->|Đã có hóa đơn| E[Bỏ qua, tăng skippedCount]
    D -->|Chưa có| F[linesFor: tính các dòng tiền]
    F -->|Không có dòng nào| D
    F -->|Có dòng| G[insertInvoice: lưu hóa đơn và các dòng]
    G --> D
    E --> D
```

Công thức mỗi dòng: **số lượng × đơn giá**, làm tròn đến đồng. Ví dụ căn P501 trong dữ liệu mẫu, rộng 75,5 m², có 2 xe máy và 1 ô tô:

| Hóa đơn | Cách tính | Số tiền |
| --- | --- | ---: |
| Dịch vụ 11/2026 | 75,5 × 10.000 | 755.000 |
| Dịch vụ 12/2026 | 75,5 × 11.000 | 830.500 |
| Quản lý 12/2026 | 75,5 × 7.000 | 528.500 |
| Gửi xe 12/2026 | 2 × 70.000 + 1 × 1.200.000 | 1.340.000 |

Hai tháng có tiền dịch vụ khác nhau vì đơn giá mới có hiệu lực từ 01/12. `ratesEffectiveOn` lấy đơn giá **mới nhất có hiệu lực trước hoặc đúng ngày đầu kỳ**.

- **Lập lại an toàn.** Bấm hai lần không sinh hóa đơn trùng: lần sau bỏ qua những gì đã có. MySQL cũng chặn bằng khóa duy nhất (căn hộ, kỳ, loại phí).
- **Được ăn cả, ngã về không.** Thiếu một đơn giá cần dùng thì ném lỗi và cả giao dịch bị hủy, không có chuyện lập được nửa tòa nhà.
- **Chụp lại số liệu.** Hóa đơn lưu diện tích (`areaSnapshot`), dòng hóa đơn lưu đơn giá. Sau này sửa diện tích căn hộ, hóa đơn cũ không đổi.

### 4.3 Thu tiền và chống thu trùng

Đây là phần khó nhất và đáng đọc kỹ nhất. Đọc: [`CollectionCounterPage.tsx`](../ui/src/features/collection/CollectionCounterPage.tsx) → [`ReceiptController.createReceipt`](../backend/src/main/java/congnghephanmem/backend/collection/ReceiptController.java) → [`ReceiptService`](../backend/src/main/java/congnghephanmem/backend/collection/ReceiptService.java).

**Bài toán:** thủ quỹ bấm "Thu tiền", mạng đứt trước khi có phản hồi. Tiền đã ghi hay chưa? Bấm lại thì có bị thu hai lần không?

**Cách giải:** giao diện sinh một mã giao dịch (UUID) cho mỗi lần thu và gửi trong header `Idempotency-Key`. Khi thử lại, nó gửi **đúng mã cũ**.

```mermaid
sequenceDiagram
    participant U as Quầy thu
    participant S as ReceiptService
    participant D as MySQL
    U->>S: Thu 328.500, mã K1
    S->>D: Lưu phiếu, cộng số đã nộp
    S--xU: Mạng đứt, không nhận được phản hồi
    U->>S: Thử lại, vẫn mã K1
    S->>D: Tìm phiếu có mã K1
    D-->>S: Đã có
    S-->>U: 200, trả lại phiếu cũ, không thu thêm
```

| Tình huống | Kết quả |
| --- | --- |
| Mã mới | `201`, lập phiếu |
| Mã cũ, nội dung giống | `200`, trả phiếu đã lập |
| Mã cũ, nội dung khác | `409 IDEMPOTENCY_CONFLICT` |
| Thu nhiều hơn số còn nợ | `409 OVERPAYMENT` |

`createReceiptTx` làm trong **một giao dịch**:

1. `ReceiptValidator` kiểm tra mã và dữ liệu gửi lên.
2. Tìm phiếu đã có cùng mã (bảng trên).
3. Sắp xếp các khoản theo loại và id, rồi gọi `collect` cho từng khoản.
4. `collect` chuyển sang `payInvoice`, `payUtilityBill` hoặc `donate`: khóa dòng, kiểm tra thuộc đúng căn hộ và không thu quá, rồi cộng `paidAmount`.
5. `nextReceiptNo` khóa bộ đếm của tháng và cấp số dạng `PT-202612-0005`.
6. Lưu phiếu và các dòng.

**Vì sao phải sắp xếp ở bước 3?** Hai quầy cùng thu hóa đơn 1 và 2. Nếu quầy A khóa 1 rồi chờ 2, quầy B khóa 2 rồi chờ 1, cả hai chờ nhau mãi (deadlock). Khóa theo cùng một thứ tự làm giảm hẳn khả năng này.

**Vì sao `createReceipt` thử lại một lần?** Hai yêu cầu cùng mã đến gần như đồng thời thì cả hai đều chưa thấy phiếu cũ. Yêu cầu chậm hơn sẽ gặp lỗi trùng mã hoặc thấy khoản nợ đã trả xong. Chạy lại lần nữa, nó tìm thấy phiếu vừa lập và trả về phiếu đó.

### 4.4 Tách sổ hộ

Đọc: [`HouseholdService.splitBook`](../backend/src/main/java/congnghephanmem/backend/residency/HouseholdService.java) và [`HouseholdOperations`](../backend/src/main/java/congnghephanmem/backend/residency/HouseholdOperations.java).

Ví dụ: hai vợ chồng trẻ chuyển từ căn của bố mẹ sang căn mới.

1. `writableBook` khóa sổ nguồn, kiểm tra sổ còn mở.
2. `openBook` mở sổ mới ở căn đích, kèm người đại diện mới.
3. Với từng người chuyển đi: `endMember` (rời sổ cũ) → `join` (vào sổ mới) → `recordTemporaryEntry` (nếu là người tạm trú).
4. `handleDeparture`: nếu người đại diện của sổ cũ cũng chuyển đi mà sổ vẫn còn người, **bắt buộc** phải có người thay thế.
5. `refreshOccupancy` cập nhật trạng thái "đang ở" hoặc "trống" cho cả hai căn.

`HouseholdOperations` tồn tại vì thêm nhân khẩu, đổi đại diện, tách sổ và chuyển đi đều ghép từ cùng các bước nhỏ này. Biết các bước nhỏ rồi thì đọc hàm nào trong `HouseholdService` và `ResidencyEventService` cũng nhanh.

### 4.5 Báo cáo thu tiền

Đọc: [`ReportService.getCollectionsReport`](../backend/src/main/java/congnghephanmem/backend/report/ReportService.java).

Báo cáo có hai con số trông giống nhau nhưng khác nghĩa:

| Cột | Hỏi điều gì | Xếp vào tháng nào |
| --- | --- | --- |
| Đã phân bổ | Hóa đơn của tháng này đã được trả bao nhiêu | Tháng **của hóa đơn** |
| Thực thu | Tháng này thu được bao nhiêu tiền | Tháng **nộp tiền** |

Ví dụ: tháng 12 mới nộp phí tháng 11. Số tiền đó là "đã phân bổ" của tháng 11, nhưng là "thực thu" của tháng 12. `addBilledAndAllocated` tính cột đầu, `addCashReceived` tính cột sau.

Cả hai chỉ tính phiếu thu đến hết ngày chốt (`asOf`), nên có thể xem lại số liệu của một ngày trong quá khứ. Vì vậy báo cáo cộng từ các dòng phiếu thu, không dùng `paid_amount` hiện tại của hóa đơn.

## 5. Các kỹ thuật lặp lại trong code

| Kỹ thuật | Nhận ra qua | Để làm gì |
| --- | --- | --- |
| Giao dịch | `@Transactional` | Các thay đổi cùng thành công hoặc cùng bị hủy |
| Khóa dòng | `lockById`, `findLockedById`, `PESSIMISTIC_WRITE` | Người khác phải chờ, không cùng sửa một dòng |
| Cột tự tính | `GENERATED ALWAYS` trong [migration V1](../backend/src/main/resources/db/migration/V1__init_bluemoon_schema.sql) | MySQL tính trạng thái và thành tiền, code không thể ghi sai |
| "Chỉ một bản đang hiệu lực" | Cột `active_…` có khóa duy nhất | Mỗi căn một sổ đang mở, mỗi người một sổ |
| Chụp lại số liệu | Tên có `Snapshot` | Chứng từ cũ không đổi khi dữ liệu gốc thay đổi |
| Giờ UTC trong DB | [`VnTime`](../backend/src/main/java/congnghephanmem/backend/common/VnTime.java) | Lưu giờ UTC, hiển thị giờ Việt Nam, "hôm nay" luôn theo giờ Việt Nam |
| Kỳ là ngày đầu tháng | `period.atDay(1)` | Kỳ 12/2026 lưu thành `2026-12-01` |
| Tiền dùng `BigDecimal` | `add`, `subtract`, `compareTo` | Tránh sai số của `double` |
| Người thao tác | `currentStaff.id()` | Lấy từ phiên đăng nhập, không tin dữ liệu client gửi |

**Cột `active_…` hoạt động thế nào?** Bảng `household_books` có cột `active_apartment_id`: bằng mã căn khi sổ đang mở, bằng `NULL` khi đã đóng. Khóa duy nhất cho phép nhiều `NULL` nhưng không cho hai giá trị giống nhau. Kết quả là vô số sổ đã đóng, nhưng chỉ một sổ đang mở.

Ở giao diện có thêm hai mẫu:

- **`useQuery` / `invalidateQueries`.** `useQuery` đọc và lưu cache theo `queryKey`. Sau khi ghi thành công, code gọi `invalidateQueries` để các trang đang hiện dữ liệu đó tự tải lại.
- **`withMock`.** Mỗi nhóm API có hai bản cùng tên hàm. [`withMock`](../ui/src/lib/withMock.ts) chọn bản nào mỗi lần gọi, nên các trang không cần biết đang dùng dữ liệu thật hay mẫu.

## 6. Cú pháp dễ gây bối rối

**Java**

| Trong code | Nghĩa |
| --- | --- |
| `record RateRow(...)` | Lớp chỉ chứa dữ liệu; Java tự sinh hàm khởi tạo và hàm đọc `row.amount()` |
| `Optional<User>` và `.orElseThrow(...)` | Có thể không có giá trị; không có thì ném lỗi |
| `findByCode(...)` không có thân hàm | Spring Data tự sinh câu truy vấn từ tên hàm |
| `invoice.paidAmount = ...` | Entity dùng trường `public`, không có getter và setter |
| Sửa entity mà không gọi `save` | Trong giao dịch, Hibernate tự ghi thay đổi khi kết thúc |
| `.flush()` | Ghi xuống MySQL ngay, để bước sau hoặc khóa duy nhất thấy thay đổi |
| Hàm khởi tạo nhận nhiều service | Spring tự truyền vào (dependency injection) |

**React và TypeScript**

| Trong code | Nghĩa |
| --- | --- |
| `const [x, setX] = useState(...)` | Giá trị của màn hình; gọi `setX` thì vẽ lại |
| `useMutation({ mutationFn, onSuccess })` | Thao tác ghi dữ liệu và việc làm sau khi thành công |
| `a?.b ?? c` | Lấy `b` nếu `a` tồn tại; không có thì dùng `c` |
| `{dialog === 'split' && <SplitBookModal />}` | Chỉ hiện hộp thoại khi điều kiện đúng |
| `import ... from '@/lib/...'` | `@` là thư mục `ui/src` |
| `lazy(() => import(...))` | Chỉ tải code của trang khi mở trang đó |

## 7. Tự lần theo code khi hệ thống đang chạy

Khởi động từ thư mục gốc repo:

```bash
docker compose up -d --build
```

**Từ một nút trên màn hình tìm ra code backend:**

1. Mở http://localhost:3000, nhấn F12, chọn thẻ **Network**.
2. Bấm nút cần tìm hiểu và đọc đường dẫn, ví dụ `POST /api/v1/receipts`.
3. Tìm đường dẫn đó trong backend:

   ```bash
   grep -rn '"/receipts"' backend/src/main/java
   ```

4. Từ controller, đi tiếp vào hàm service mà nó gọi. Trong IntelliJ hoặc VS Code: giữ Ctrl và bấm vào tên hàm.

**Xem dữ liệu trong MySQL:**

```bash
docker compose exec db sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" --default-character-set=utf8mb4 bluemoon_design'
```

```sql
SELECT id, period, fee_type, amount, paid_amount, status FROM fee_invoices WHERE apartment_id = 1;
SELECT receipt_no, payer_name, total_amount FROM receipts ORDER BY id;
```

Thử lập một phiếu thu trên giao diện rồi chạy lại hai câu trên: `paid_amount` tăng và `status` tự đổi.

**Đọc test để hiểu nghiệp vụ.** Mỗi test là một ví dụ ngắn "làm thế này thì kết quả thế kia":

| Muốn hiểu | Đọc |
| --- | --- |
| Đăng nhập, khóa tạm | [`AuthApiTests`](../backend/src/test/java/congnghephanmem/backend/staff/AuthApiTests.java) |
| Ai được gọi API nào | [`ApiPermissionTests`](../backend/src/test/java/congnghephanmem/backend/security/ApiPermissionTests.java) |
| Sổ hộ, đại diện, tạm trú | [`ResidencyApiTests`](../backend/src/test/java/congnghephanmem/backend/residency/ResidencyApiTests.java) |
| Thu tiền, công nợ, báo cáo | [`CollectionsReportsApiTests`](../backend/src/test/java/congnghephanmem/backend/collection/CollectionsReportsApiTests.java) |

Chạy riêng một lớp, từ thư mục `backend/` (cần Docker; Windows dùng `.\mvnw.cmd`):

```bash
./mvnw test -Dtest=AuthApiTests
```

## 8. Câu hỏi tự kiểm tra

Thử trả lời trước khi mở đáp án.

<details>
<summary>1. Kế toán đổi đơn giá dịch vụ hôm nay. Hóa đơn tháng trước có đổi không?</summary>

Không. Dòng hóa đơn đã lưu đơn giá lúc lập. Đơn giá mới cũng là một dòng mới trong `fee_rates`, không ghi đè dòng cũ.
</details>

<details>
<summary>2. Vì sao không tìm thấy chỗ nào trong Java gán hóa đơn thành PAID?</summary>

Cột `status` do MySQL tính từ `amount` và `paid_amount`. Java chỉ cộng `paidAmount`.
</details>

<details>
<summary>3. Quản trị khóa tài khoản của một cán bộ đang làm việc. Khi nào người đó bị đẩy ra?</summary>

Ở yêu cầu kế tiếp. `StaffSessionFilter` đọc lại trạng thái tài khoản mỗi lần. Riêng khóa tạm do nhập sai mật khẩu không ngắt phiên đang mở, nếu không người ngoài chỉ cần nhập sai 5 lần là đẩy được cán bộ ra.
</details>

<details>
<summary>4. Thêm một API mới, đăng nhập đúng nhưng vẫn nhận 403. Thiếu gì?</summary>

Chưa khai báo quyền trong `SecurityConfig`, nên rơi vào `.anyRequest().denyAll()`.
</details>

<details>
<summary>5. Mạng đứt khi đang thu tiền, thủ quỹ bấm "Thử lại". Vì sao không bị thu hai lần?</summary>

Lần gửi lại dùng cùng `Idempotency-Key`. Backend tìm thấy phiếu có mã đó và trả lại phiếu cũ.
</details>

<details>
<summary>6. Người đại diện chuyển đi nhưng sổ vẫn còn người. Hệ thống xử lý thế nào?</summary>

`handleDeparture` kết thúc nhiệm kỳ đại diện và yêu cầu người thay thế. Không khai báo người thay thế thì cả thao tác bị từ chối.
</details>

<details>
<summary>7. Phí tháng 11 được nộp trong tháng 12. Báo cáo tính vào tháng nào?</summary>

Cả hai: cột "đã phân bổ" ở tháng 11, cột "thực thu" ở tháng 12.
</details>
