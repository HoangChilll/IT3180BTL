package congnghephanmem.backend.residency;

import static congnghephanmem.backend.common.export.ExcelExporter.appendRow;

import congnghephanmem.backend.common.export.ExcelExporter;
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

    private RosterExcel() {}

    /** @param rows nguồn dữ liệu, gọi hàm nhận được cho từng dòng */
    static byte[] render(LocalDate day, Map<Long, String> staffNames, Consumer<Consumer<RosterRowResponse>> rows) {
        return ExcelExporter.build(workbook -> {
            var people = workbook.createSheet("Nhân khẩu");
            var events = workbook.createSheet("Biến động");
            appendRow(people, PEOPLE_COLUMNS);
            appendRow(events, EVENT_COLUMNS);
            rows.accept(r -> {
                appendRow(people, day, r.residentId(), r.fullName(), r.cccd(), r.apartmentId(), r.apartmentCode(),
                        r.householdBookId(), r.relationship(), r.residencyStatus());
                for (var e : r.events()) {
                    appendRow(events, e.id(), e.residentId(), e.apartmentId(), e.destinationApartmentId(),
                            e.eventType(), e.fromDate(), e.toDate(), e.reason(),
                            staffNames.getOrDefault(e.recordedBy(), ""), e.createdAt());
                }
            });
        });
    }
}
