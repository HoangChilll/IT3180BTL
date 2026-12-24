# Báo cáo thực thi kiểm thử UI · 24/12/2026

**13/14 ca đã chạy đạt.** UI-06 gặp [BUG-01](bug-report.md). Chưa thể kết luận về luồng thu tiền qua API thật vì chưa có cơ sở dữ liệu thử riêng cho UI-08 đến UI-15.

| Phạm vi | Thiết kế | Đạt | Lỗi | Chưa chạy |
| --- | ---: | ---: | ---: | ---: |
| Mock | 14 | 13 | 1 | 0 |
| Live API | 8 | 0 | 0 | 8 |
| **Tổng** | **22** | **13** | **1** | **8** |

Mã ứng dụng `1cf4752` · Windows · Node 24.19.0 · Edge 159.0.4402.78 headless · Playwright Core 1.67.0-alpha-2026-12-17. Build TypeScript và Vite thành công. Đã chạy [script](smoke.cjs) ở 1366 × 768, đổi sang 390 × 844 cho UI-05 và UI-06. Script trả mã 1 do UI-06.

## Kết quả theo [ca kiểm thử](ui-test-cases.md)

Xem [log đầy đủ](evidence/run.txt) và [hướng dẫn chạy lại](evidence.md).

| Mã | Kết quả | Quan sát |
| --- | --- | --- |
| UI-01 | Đạt | `/reports` chuyển đến [trang đăng nhập](evidence/01.png) |
| UI-02 | Đạt | Ô tên trống báo thiếu và nhận con trỏ |
| UI-03 | Đạt | Ô mật khẩu trống báo thiếu và nhận con trỏ |
| UI-04 | Đạt | Trường kiểu `password`, [ký tự được che](evidence/04.png) |
| UI-05 | Đạt | Trang rộng 390 px, đáy [nút đăng nhập](evidence/05.png) ở 505,5 px |
| UI-06 | Lỗi | Bấm nhãn tên, phần tử nhận focus là `BODY` · [BUG-01](bug-report.md) |
| UI-07 | Đạt | Về `/`, thấy [Bảng điều khiển](evidence/07.png) |
| UI-08–11 | Chưa chạy | Chưa xác minh phiên, quyền và hồ sơ QA01 qua API thật |
| UI-12–15 | Chưa chạy | Chưa lập phiếu và đối chiếu thay đổi số dư trên MySQL |
| UI-16 | Đạt | Có một dòng `admin.quan` trong danh sách cán bộ |
| UI-17 | Đạt | Mở lại trang cán bộ sau đăng xuất đưa về `/login` |
| UI-18 | Đạt | Tên không tồn tại bị từ chối, vẫn ở `/login` |
| UI-19 | Đạt | Thủ quỹ bị chặn tại `/reports` và [trang cán bộ](evidence/19.png) |
| UI-20 | Đạt | [Một phiếu PT-202612-0001](evidence/20.png) của A-1201, tổng 1.712.250 đ |
| UI-21 | Đạt | Chi tiết A-1201 hiện tầng 12, diện tích 78,5 m² |
| UI-22 | Đạt | [Phí quản lý A-1201](evidence/22.png) còn 288.750 đ sau khi nộp 300.000 đ trên tổng 588.750 đ |

**Việc cần kiểm tra tiếp** là chạy UI-08–15 trên môi trường thử và kiểm tra lại UI-06 sau khi sửa theo [checklist hồi quy](regression-checklist.md).
