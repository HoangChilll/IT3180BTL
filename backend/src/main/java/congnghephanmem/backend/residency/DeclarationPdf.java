package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.export.PdfExporter;
import congnghephanmem.backend.common.export.PrintFormat;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.ResidencyEvent;
import congnghephanmem.backend.entity.Resident;
import java.util.List;

/** Phiếu khai báo tạm trú, tạm vắng (A25). */
final class DeclarationPdf {
    private DeclarationPdf() {}

    static byte[] render(ResidencyEvent event, Resident resident, Apartment apartment, String recorderName) {
        String title = event.eventType.equals("ABSENT") ? "PHIẾU KHAI BÁO TẠM VẮNG" : "PHIẾU KHAI BÁO TẠM TRÚ";
        return PdfExporter.toPdf(title, List.of(
                "Số phiếu: " + event.id,
                "Họ và tên: " + resident.fullName,
                "CCCD: " + resident.cccd + "     Căn hộ: " + apartment.code,
                "Từ ngày: " + PrintFormat.date(event.fromDate)
                        + "     Đến ngày: " + (event.toDate == null ? "Chưa xác định" : PrintFormat.date(event.toDate)),
                "Lý do: " + event.reason,
                "Ngày ghi nhận: " + PrintFormat.date(VnTime.fromUtc(event.createdAt).toLocalDate())
                        + "     Cán bộ ghi nhận: " + recorderName,
                "",
                "Người khai (ký và ghi rõ họ tên)"));
    }
}
