package congnghephanmem.backend.common.error;

import java.util.Map;

/** Tên tiếng Việt của trường và đối tượng trong thông báo lỗi hiển thị cho cán bộ. */
final class ErrorLabels {
    private static final Map<String, String> LABELS = Map.ofEntries(
            // Trường dữ liệu
            Map.entry("username", "tên đăng nhập"),
            Map.entry("password", "mật khẩu"),
            Map.entry("initialPassword", "mật khẩu ban đầu (ít nhất 8 ký tự, có cả chữ và số)"),
            Map.entry("oldPassword", "mật khẩu hiện tại"),
            Map.entry("newPassword", "mật khẩu mới"),
            Map.entry("fullName", "họ tên"),
            Map.entry("roleCode", "vai trò"),
            Map.entry("status", "trạng thái"),
            Map.entry("reason", "lý do"),
            Map.entry("email", "email"),
            Map.entry("phone", "số điện thoại"),
            Map.entry("code", "mã căn hộ"),
            Map.entry("floor", "tầng (1–30)"),
            Map.entry("area", "diện tích (30–250 m²)"),
            Map.entry("apartmentType", "loại căn hộ"),
            Map.entry("notes", "ghi chú"),
            Map.entry("bookNo", "số sổ hộ"),
            Map.entry("issuedOn", "ngày cấp sổ"),
            Map.entry("closedOn", "ngày đóng sổ"),
            Map.entry("effectiveDate", "ngày hiệu lực"),
            Map.entry("fromDate", "ngày bắt đầu"),
            Map.entry("toDate", "ngày kết thúc"),
            Map.entry("date range", "khoảng ngày"),
            Map.entry("cccd", "số CCCD (12 chữ số)"),
            Map.entry("dob", "ngày sinh"),
            Map.entry("gender", "giới tính"),
            Map.entry("relationship", "quan hệ với chủ hộ"),
            Map.entry("residencyStatus", "tình trạng cư trú"),
            Map.entry("eventType", "loại biến động"),
            Map.entry("format", "định dạng file"),
            Map.entry("residentId", "cư dân không thuộc sổ hộ này"),
            Map.entry("residentId/newResident", "chọn một cư dân có sẵn hoặc nhập cư dân mới"),
            Map.entry("replacementRepresentative", "cần người đại diện thay thế không thuộc nhóm chuyển đi"),
            Map.entry("destinationApartmentId", "căn hộ đích phải khác căn hiện tại"),
            Map.entry("destination household", "căn hộ đích chưa có sổ hộ đang mở"),
            Map.entry("overlapping household books", "căn hộ đã có sổ hộ trong khoảng thời gian này"),
            Map.entry("overlapping books", "căn hộ đã có sổ hộ khác trong khoảng thời gian này"),
            Map.entry("overlapping memberships", "cư dân đang thuộc một sổ hộ khác trong khoảng thời gian này"),
            Map.entry("overlapping absences", "cư dân đã có đợt tạm vắng khác trùng ngày, hãy kết thúc đợt đó trước"),
            Map.entry("book date", "sổ hộ đã đóng hoặc ngày trước ngày cấp sổ"),
            Map.entry("membership date", "ngày phải sau ngày cư dân vào sổ hộ này"),
            Map.entry("no membership on fromDate", "cư dân không thuộc sổ hộ nào vào ngày bắt đầu"),
            Map.entry("move fields", "chuyển đi không có ngày kết thúc; căn đích và quan hệ tại căn đích phải đi cùng nhau"),
            Map.entry("event fields", "tạm trú, tạm vắng không có thông tin chuyển căn hay đại diện thay thế"),
            Map.entry("split", "chọn ít nhất một thành viên và căn hộ đích khác căn hiện tại"),
            // Đối tượng
            Map.entry("User", "tài khoản cán bộ"),
            Map.entry("Apartment", "căn hộ"),
            Map.entry("Household book", "sổ hộ"),
            Map.entry("Resident", "cư dân"),
            Map.entry("Residency event", "biến động cư trú"));

    private ErrorLabels() {}

    static String of(String name) {
        return LABELS.getOrDefault(name, name);
    }

    static String invalid(String field) {
        return "Dữ liệu không hợp lệ: " + of(field);
    }
}
