# Báo cáo thực thi ngày 24/12/2026

BlueMoon 1cf4752 trên Windows, Node 24.19.0, Edge 159.0.4402.78 headless, Playwright Core 1.67.0-alpha-2026-12-17. Build TypeScript và Vite thành công. Chạy Mock ở 1366 × 768 và 390 × 844.

**15 ca thiết kế, 7 đã chạy, 6 đạt, 1 lỗi, 8 chưa chạy.** Xem [test case](ui-test-cases.md) và [bằng chứng](evidence.md).

| Mã UI | Kết quả | Quan sát |
|---|---|---|
| 01 | Đạt | /reports chuyển sang /login |
| 02, 03 | Đạt | valueMissing và focus đúng ở từng ô |
| 04 | Đạt | Kiểu password |
| 05 | Đạt | Rộng 390 px, đáy nút ở 505,5 px |
| 06 | Lỗi | [BUG-01](bug-report.md) |
| 07 | Đạt | Về / và thấy Bảng điều khiển |
| 08–15 | Chưa chạy | Đợt này chỉ dùng Mock, chưa đối soát với API và CSDL thật |

Chưa đủ căn cứ đề xuất phát hành. Cần kiểm tra lại BUG-01 và chạy các luồng Live API.
