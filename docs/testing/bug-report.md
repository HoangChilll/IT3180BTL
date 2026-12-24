# BUG-01 · Bấm nhãn “Tên đăng nhập” không đưa con trỏ vào ô

| Thuộc tính | Chi tiết |
| --- | --- |
| Trạng thái | Mở · phát hiện ngày 24/12/2026 |
| Mức độ | Nhẹ · có thể bấm trực tiếp vào ô để nhập |
| Ca liên quan | [UI-06](ui-test-cases.md) · P1 |
| Môi trường | BlueMoon `1cf4752`, Edge 159.0.4402.78 trên Windows, Mock, vùng hiển thị 390 × 844 |

## Cách tái hiện

1. Mở `/login` với nguồn “Dữ liệu mẫu (Mock)”. Thay hai giá trị mặc định bằng `qa_demo` và `dummy`.
2. Đặt con trỏ trong ô mật khẩu rồi bấm vào chữ **Tên đăng nhập** phía trên ô tên.
3. Gõ thử một ký tự hoặc kiểm tra `document.activeElement` ngay sau khi bấm.

**Mong đợi** con trỏ chuyển vào ô tên và người dùng có thể sửa tên ngay.

**Thực tế** ô tên không nhận con trỏ. [Log UI-06](evidence/run.txt) ghi `usernameFocused=false` và `activeTag=BODY`. Đối chiếu [ảnh trước khi bấm](evidence/05.png) và [ảnh sau khi bấm](evidence/06.png).

## Đề xuất sửa và kiểm tra lại

Trong [LoginPage.tsx](../../ui/src/features/staff/LoginPage.tsx), nhãn nằm ngoài ô nhập và thiếu liên kết `htmlFor` với `id`. Đề xuất liên kết từng nhãn với ô tương ứng. Sau khi sửa, thử cả hai nhãn bằng chuột và thao tác chạm, kiểm tra thứ tự Tab và chạy lại UI-02–07. Ghi commit, kết quả và bằng chứng mới trước khi đóng lỗi.
