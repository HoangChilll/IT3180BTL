# Bằng chứng và cách chạy lại

[Log Edge](evidence/run.txt) ghi kết quả UI-01 đến UI-07. Ảnh [01](evidence/01.png) chụp sau khi xóa giá trị mẫu, [04](evidence/04.png) sau khi nhập mật khẩu, [05](evidence/05.png) ở chiều rộng 390 px và [07](evidence/07.png) sau đăng nhập. Dùng log để xác nhận focus của UI-02, UI-03 và UI-06.

Từ gốc repo, dùng Node 24 và Edge đã cài. Mở PowerShell thứ nhất và chạy lần lượt

```powershell
$env:VITE_USE_MOCK='true'
npm.cmd ci --prefix ui
npm.cmd --prefix ui run build
npm.cmd --prefix ui run preview -- --host 127.0.0.1 --port 4273 --strictPort
```

Trong PowerShell thứ hai ở gốc repo, chạy

```powershell
npm.cmd install --prefix "$env:TEMP/bluemoon-qa" --no-save playwright-core@1.67.0-alpha-2026-12-17
$env:NODE_PATH="$env:TEMP/bluemoon-qa/node_modules"
node docs/testing/smoke.cjs
```

[Script](smoke.cjs) ghi đè bốn ảnh và in kết quả ra terminal. Lưu riêng bằng chứng cũ trước khi chạy lại. Mã thoát 1 khi có lỗi, kể cả BUG-01. Khi cập nhật báo cáo, lưu log mới cùng ảnh và ghi commit đã kiểm tra.
