# Bản đồ code

Tài liệu này trả lời câu hỏi "chức năng này nằm ở đâu". Muốn hiểu code chạy thế nào, đọc [Đọc hiểu source code](doc-hieu-source.md). Mã trong ngoặc (A07, B01, C02…) là mã API trong tài liệu thiết kế, cũng được ghi trong comment của code.

## Một yêu cầu đi qua những đâu

```text
Trang React  →  features/<chức năng>/api.ts  →  Controller  →  Service  →  Repository  →  MySQL
```

| Tầng | Việc của tầng này | Không làm |
| --- | --- | --- |
| Controller | Đọc tham số HTTP, gọi service, chọn mã trả về hoặc trả file | Tính toán, truy vấn |
| Service | Kiểm tra quy tắc nghiệp vụ, mở giao dịch | Biết về HTTP, cookie |
| Repository | Truy vấn và khóa dòng | Quy tắc nghiệp vụ |
| Entity | Ánh xạ một bảng | Bị sửa khi chưa thống nhất với nhóm |

Tên hàm dùng chung một quy ước: `list…` lấy danh sách có phân trang, `get…` lấy một bản ghi, `create…` tạo mới, `update…` sửa một phần.

**Hai bên dùng chung tên.** Biết chức năng thuộc nhóm nào là biết cả hai thư mục:

| Nhóm | Backend | Giao diện |
| --- | --- | --- |
| Đăng nhập, cán bộ | `staff` | `features/staff` |
| Căn hộ, dân cư | `residency` | `features/residency` |
| Phí, hóa đơn, xe, thu hộ | `billing` | `features/billing` |
| Công nợ, phiếu thu | `collection` | `features/collection` |
| Báo cáo thu | `report` | `features/report` |

## Backend

Thư mục gốc: `backend/src/main/java/congnghephanmem/backend/`.

Trong mỗi nhóm, tên file cho biết vai trò: `ApartmentController` nhận yêu cầu, `ApartmentService` xử lý nghiệp vụ, `dto/ApartmentDtos` chứa mọi dữ liệu gửi và nhận của controller đó. Test nằm ở `backend/src/test`, cùng tên thư mục.

### `staff` · Đăng nhập và tài khoản cán bộ

| Chức năng | Service và hàm |
| --- | --- |
| Đăng nhập, khóa tạm khi nhập sai nhiều lần | `AuthService.authenticate` |
| Thông tin phiên hiện tại | `AuthService.session` |
| Tự đổi mật khẩu | `AuthService.changePassword` |
| Danh sách, chi tiết cán bộ (A02, A03) | `AdminUserService.listUsers`, `getUser` |
| Tạo, sửa tài khoản (A04, A05) | `AdminUserService.createUser`, `updateUser` |
| Khóa, mở khóa tài khoản (A06) | `AdminUserService.updateStatus` |
| Đặt lại mật khẩu cho cán bộ | `AdminUserService.resetPassword` |

### `residency` · Căn hộ và dân cư

| Chức năng | Service và hàm |
| --- | --- |
| Hồ sơ căn hộ (A07–A10) | `ApartmentService.listApartments`, `getApartment`, `createApartment`, `updateApartment` |
| Xem, mở, sửa hoặc đóng sổ hộ (A11–A14) | `HouseholdService.listBooks`, `getBook`, `createBook`, `updateBook` |
| Lịch sử và đổi người đại diện (A15, A16) | `HouseholdService.listRepresentatives`, `changeRepresentative` |
| Tách sổ hộ (A17) | `HouseholdService.splitBook` |
| Thêm nhân khẩu vào sổ (A20) | `HouseholdService.addMember` |
| Hồ sơ cư dân (A18, A19, A21) | `ResidentService.listResidents`, `getResident`, `updateResident` |
| Ghi tạm trú, tạm vắng, chuyển đi (A22) | `ResidencyEventService.recordEvent` |
| Danh sách, kết thúc biến động (A23, A24) | `ResidencyEventService.listEvents`, `endEvent` |
| Phiếu khai báo PDF (A25) | `ResidencyEventService.printDeclaration`, trình bày ở `DeclarationPdf` |
| Báo cáo nhân khẩu, xuất Excel (A26) | `RosterService.getRoster`, `exportRoster`, trình bày ở `RosterExcel` |

`HouseholdOperations` chứa các bước nhỏ mà nhiều chức năng cùng dùng: khóa sổ để sửa (`writableBook`), cho người vào sổ (`join`), cho người rời sổ (`endMember`), xử lý khi người đại diện chuyển đi (`handleDeparture`), cập nhật trạng thái căn theo số người đang ở (`refreshOccupancy`).

### `billing` · Phí, đóng góp và hóa đơn

| Chức năng | Service và hàm |
| --- | --- |
| Đơn giá theo ngày hiệu lực (B01, B02) | `FeeRateService.listRates`, `createRate` |
| Đợt đóng góp (B03–B06) | `CampaignService.listCampaigns`, `getCampaign`, `createCampaign`, `updateCampaign` |
| Lập hóa đơn cả tòa nhà cho một kỳ (B07) | `InvoiceService.generateInvoices` |
| Xem hóa đơn (B08, B09) | `InvoiceService.listInvoices`, `getInvoice` |
| Bảng kê phí theo căn (B10) | `InvoiceService.getStatement` |
| Xe gửi hầm (V2-B01–V2-B04) | `VehicleService.listVehicles`, `getVehicle`, `createVehicle`, `updateVehicle` |
| Hóa đơn điện, nước, Internet (V2-B05–V2-B08) | `UtilityBillService.listUtilityBills`, `getUtilityBill`, `createUtilityBill`, `updateUtilityBill` |

`BillingRules` chứa quy tắc kiểm tra dữ liệu dùng chung. `FilteredQuery` ghép các bộ lọc tùy chọn thành câu truy vấn có phân trang.

### `collection` · Công nợ và phiếu thu

| Chức năng | Service và hàm |
| --- | --- |
| Tra công nợ một căn (C01) | `DebtService.getDebts` |
| Lập phiếu thu, chống thu trùng (C02) | `ReceiptService.createReceipt`; từng dòng thu ở `payInvoice`, `payUtilityBill`, `donate` |
| Tra cứu phiếu (C03, C04) | `ReceiptService.listReceipts`, `getReceipt` |
| In phiếu thu PDF (C05) | `ReceiptService.generateReceiptPdf`, trình bày ở `ReceiptPdf` |
| Kiểm tra yêu cầu lập phiếu | `ReceiptValidator` |

### `report` · Báo cáo

| Chức năng | Service và hàm |
| --- | --- |
| Phải thu và thực thu theo tháng, quý (C06) | `ReportService.getCollectionsReport` |
| Công nợ từng căn (C07) | `ReportService.getApartmentBalancesReport` |
| Danh sách đóng góp (C08) | `ReportService.getDonationsReport` |
| Xuất PDF, Excel | `ReportExporter` |

### `security` · Phân quyền

| Cần tìm | File |
| --- | --- |
| Vai trò nào gọi được API nào | `SecurityConfig` |
| Cán bộ đang đăng nhập | `CurrentStaff` |
| Kiểm tra phiên còn hiệu lực ở mỗi yêu cầu | `StaffSessionFilter` |
| Quy tắc mật khẩu | `PasswordPolicy` |
| Tạo tài khoản quản trị đầu tiên | `AdminBootstrap` |

### `common` · Dùng chung

| Cần tìm | File |
| --- | --- |
| Báo lỗi nghiệp vụ có mã | `error/ApiException` |
| Đổi exception thành JSON `{code, message}` | `error/ApiExceptionHandler`; `BillingExceptionHandler` và `CollectionExceptionHandler` bổ sung cho phân hệ của mình |
| Giới hạn và kết quả phân trang | `page/Paging`, `page/PageResponse` |
| Tạo PDF, Excel, phản hồi tải file | `export/PdfExporter`, `export/ExcelExporter`, `export/FileDownload` |
| Đổi giờ Việt Nam và UTC | `VnTime` |

> Sơ đồ lớp [08-class-service.svg](so-do/08-class-service.svg) vẽ theo thiết kế ban đầu: `BillingService` trong sơ đồ nay là năm service của gói `billing`.

## Giao diện

Thư mục gốc: `ui/src/`. Mỗi thư mục trong `features/` có các trang và bốn file:

| File | Nội dung |
| --- | --- |
| `api.ts` | Trang chỉ import file này. Tự chọn bản thật hoặc dữ liệu mẫu |
| `api.live.ts` | Gọi backend, mỗi hàm ghi mã và đường dẫn API |
| `api.mock.ts` | Mô phỏng backend bằng dữ liệu trong `src/mock/` |
| `types.ts` | Kiểu dữ liệu gửi và nhận, tương ứng thư mục `dto` của backend |

| Chức năng | Thư mục | Trang và hộp thoại |
| --- | --- | --- |
| Đăng nhập, đổi mật khẩu | `features/staff` | `LoginPage`, `NightBuildings` (hình nền), `ChangePasswordModal`; `RoleContext` giữ phiên hiện tại |
| Tài khoản cán bộ | `features/staff` | `StaffUsersPage`, `ResetPasswordModal` |
| Căn hộ | `features/residency` | `ApartmentsPage`, `ApartmentDetailPage` |
| Sổ hộ và người đại diện | `features/residency/apartment-detail` | `HouseholdBooksTab`, `RepresentativesTab`, `OpenBookModal`, `CloseBookModal`, `ChangeRepresentativeModal`, `SplitBookModal`, `AddMemberModal` |
| Cư dân, biến động, báo cáo nhân khẩu | `features/residency` | `ResidentsPage`, `ResidencyEventsPage`, `ResidencyRosterPage` |
| Đơn giá, đóng góp, hóa đơn | `features/billing` | `FeeRatesPage`, `DonationCampaignsPage`, `FeeInvoicesPage` |
| Xe, hóa đơn thu hộ | `features/billing` | `VehiclesPage`, `UtilityBillsPage` |
| Thu tiền, tra phiếu | `features/collection` | `CollectionCounterPage`, `ReceiptsPage` |
| Báo cáo thu | `features/report` | `ReportsCenterPage`, `BilledChart` |
| Trang tổng quan | `features/dashboard` | `DashboardPage`, `BuildingFacade` (sơ đồ căn hộ) |

Trang nào hiện với vai trò nào được khai báo ở `lib/permissions.ts`. Quyền thật vẫn do backend quyết định.

## Thêm một API mới

1. Thêm record cho dữ liệu gửi và nhận vào file `<Nhóm>Dtos.java` trong `<chức năng>/dto/`.
2. Viết nghiệp vụ trong service; báo lỗi bằng `ApiException` có mã rõ ràng.
3. Thêm hàm vào controller cùng thư mục.
4. **Khai báo quyền trong `SecurityConfig`.** API chưa khai báo sẽ bị từ chối.
5. Thêm một dòng vào ma trận trong `ApiPermissionTests` và viết test cho nghiệp vụ.
6. Ở giao diện, thêm kiểu vào `types.ts`, rồi thêm hàm cùng tên vào `api.live.ts` và `api.mock.ts`; thiếu một bên thì `npm run build` báo lỗi.
