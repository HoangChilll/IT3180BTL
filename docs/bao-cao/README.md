# Sơ đồ và minh chứng của báo cáo

- `so-do/`: mã nguồn PlantUML (`.puml`) và ảnh của các biểu đồ ở Chương 4, 5, 6.
- `kiem-thu/`: script Node.js và kết quả (`.json`) của Chương 8.

| Script | Nội dung |
| --- | --- |
| `tc.mjs` | 29 test case của UC-012, UC-010, UC-007 |
| `pdf.mjs` | TC-012-14: chặn tải PDF trên giao diện |
| `kb.mjs` | 5 kịch bản liên chức năng và 14 lỗi đã sửa |
| `nfr.mjs` | Đo tải; `nfr-goc.json` trước và `nfr-sau-sua.json` sau khi sửa BUG-041 |
| `look.mjs` | Đo chiều rộng 15 trang ở màn hình 390 px |

Các script **ghi dữ liệu thật** vào hệ thống được gọi, nên chỉ chạy trên một bản cài thử riêng với `docs/seed.sql` vừa nạp, và nạp lại dữ liệu trước mỗi script. `nfr.mjs` cần thêm 1.000 căn có mã T0001 đến T1000. Đặt địa chỉ API ở biến `B`, địa chỉ giao diện ở `UI`, mật khẩu tài khoản mẫu ở `QP`; `look.mjs` và `pdf.mjs` cần `playwright-core`.

```sh
B=http://127.0.0.1:3000/api/v1 QP=<mật khẩu> node tc.mjs
```
