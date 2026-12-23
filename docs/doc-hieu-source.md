# Đọc hiểu source code BlueMoon

Tài liệu này giải thích code **chạy như thế nào** và **vì sao viết như vậy**. Nếu chỉ cần tra một chức năng nằm ở file nào, dùng [Bản đồ code](ban-do-code.md).

Nên đọc phần 1 đến 3 trước, sau đó chọn luồng mình quan tâm ở phần 4 và mở file code song song.

- [1. Hệ thống làm gì](#1-hệ-thống-làm-gì)
- [2. Dữ liệu liên hệ với nhau ra sao](#2-dữ-liệu-liên-hệ-với-nhau-ra-sao)
- [3. Một yêu cầu đi qua code thế nào](#3-một-yêu-cầu-đi-qua-code-thế-nào)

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
