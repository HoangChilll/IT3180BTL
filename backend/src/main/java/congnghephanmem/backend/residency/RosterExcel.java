package congnghephanmem.backend.residency;

import static congnghephanmem.backend.common.export.ExcelExporter.appendRow;

import congnghephanmem.backend.common.export.ExcelExporter;
import congnghephanmem.backend.common.export.PrintFormat;
import congnghephanmem.backend.residency.dto.RosterDtos.RosterRowResponse;
import java.time.LocalDate;
import java.util.Map;
import java.util.function.Consumer;

/** File Excel báo cáo nhân khẩu: một trang tính nhân khẩu và một trang tính biến động. */
final class RosterExcel {
    private static final Object[] PEOPLE_COLUMNS = {
        "Ngày chốt", "Mã cư dân", "Họ tên", "CCCD", "Mã căn hộ", "Căn hộ", "Sổ hộ", "Quan hệ", "Trạng thái"
    };
    private static final Object[] EVENT_COLUMNS = {
        "Mã biến động", "Mã cư dân", "Căn nguồn", "Căn đích", "Loại", "Từ ngày", "Đến ngày", "Lý do", "Cán bộ", "Ngày ghi"
    };

    private static final Map<String, String> RELATIONSHIPS = Map.of(
            "HEAD", "Chủ hộ", "SPOUSE", "Vợ/chồng", "CHILD", "Con", "PARENT", "Cha/mẹ", "OTHER", "Khác");
    private static final Map<String, String> STATUSES = Map.of(
            "PERMANENT", "Thường trú", "TEMPORARY", "Tạm trú", "ABSENT", "Tạm vắng", "MOVED_OUT", "Đã chuyển đi");
    private static final Map<String, String> EVENT_TYPES = Map.of(
            "TEMPORARY", "Tạm trú", "ABSENT", "Tạm vắng", "MOVE", "Chuyển đi hoặc chuyển căn");

    private RosterExcel() {}

    /**
     * @param apartmentCodes mã căn theo ID, để in căn nguồn và căn đích của biến động
     * @param rows nguồn dữ liệu, gọi hàm nhận được cho từng dòng
     */
    static byte[] render(
            LocalDate day,
            Map<Long, String> staffNames,
            Map<Long, String> apartmentCodes,
            Consumer<Consumer<RosterRowResponse>> rows) {
        return ExcelExporter.build(workbook -> {
            var people = workbook.createSheet("Nhân khẩu");
            var events = workbook.createSheet("Biến động");
            appendRow(people, PEOPLE_COLUMNS);
            appendRow(events, EVENT_COLUMNS);
            rows.accept(r -> {
                appendRow(people, PrintFormat.date(day), r.residentId(), r.fullName(), r.cccd(), r.apartmentId(), r.apartmentCode(),
                        r.householdBookId(), label(RELATIONSHIPS, r.relationship()), label(STATUSES, r.residencyStatus()));
                for (var e : r.events()) {
                    appendRow(events, e.id(), e.residentId(), apartmentCodes.get(e.apartmentId()),
                            e.destinationApartmentId() == null ? null : apartmentCodes.get(e.destinationApartmentId()),
                            label(EVENT_TYPES, e.eventType()), PrintFormat.date(e.fromDate()),
                            PrintFormat.date(e.toDate()), e.reason(),
                            staffNames.getOrDefault(e.recordedBy(), ""), PrintFormat.date(e.createdAt().toLocalDate()));
                }
            });
        });
    }

    private static String label(Map<String, String> labels, String code) {
        return code == null ? null : labels.getOrDefault(code, code);
    }
}
