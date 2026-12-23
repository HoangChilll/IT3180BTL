package congnghephanmem.backend.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;

import congnghephanmem.backend.entity.*;
import congnghephanmem.backend.common.VnTime;

import org.springframework.http.*;

import java.io.*;

public final class ResidencyExports {
    private ResidencyExports() {}

    static ResponseEntity<byte[]> attachment(String filename, String type, byte[] bytes) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(type))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename).build().toString())
                .body(bytes);
    }

    public static ResponseEntity<byte[]> declaration(
            ResidencyEvent e, Resident r, Apartment a, String recorderName) {
        var output = new ByteArrayOutputStream();
        try (var document = new Document(PageSize.A4, 50, 50, 55, 50)) {
            PdfWriter.getInstance(document, output);
            document.open();
            var face =
                    BaseFont.createFont(
                            "liberation/LiberationSans-Regular.ttf", BaseFont.IDENTITY_H, true);
            var body = new Font(face, 12);
            String title =
                    e.eventType.equals("ABSENT")
                            ? "PHIẾU KHAI BÁO TẠM VẮNG"
                            : "PHIẾU KHAI BÁO TẠM TRÚ";
            document.add(new Paragraph(title, new Font(face, 18, Font.BOLD)));
            document.add(new Paragraph("Số phiếu: " + e.id, body));
            document.add(new Paragraph("Họ và tên: " + r.fullName, body));
            document.add(new Paragraph("CCCD: " + r.cccd + "     Căn hộ: " + a.code, body));
            document.add(
                    new Paragraph(
                            "Từ ngày: "
                                    + e.fromDate
                                    + "     Đến ngày: "
                                    + (e.toDate == null ? "Chưa xác định" : e.toDate),
                            body));
            document.add(new Paragraph("Lý do: " + e.reason, body));
            document.add(
                    new Paragraph(
                            "Ngày ghi nhận: "
                                    + VnTime.fromUtc(e.createdAt).toLocalDate()
                                    + "     Cán bộ ghi nhận: "
                                    + recorderName,
                            body));
            document.add(new Paragraph("Người khai (ký và ghi rõ họ tên)", body));
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return attachment("declaration-" + e.id + ".pdf", "application/pdf", output.toByteArray());
    }

    public static ResponseEntity<byte[]> roster(
            java.time.LocalDate day,
            java.util.Map<Long, String> staffNames,
            java.util.function.Consumer<
                            java.util.function.Consumer<
                                    congnghephanmem.backend.dto.response.RosterRowResponse>>
                    rows) {
        try (var workbook = new org.apache.poi.xssf.streaming.SXSSFWorkbook();
                var output = new ByteArrayOutputStream()) {
            var people = workbook.createSheet("Nhân khẩu");
            var events = workbook.createSheet("Biến động");
            writeRow(
                    people,
                    0,
                    "Ngày chốt",
                    "Mã cư dân",
                    "Họ tên",
                    "CCCD",
                    "Mã căn hộ",
                    "Căn hộ",
                    "Sổ hộ",
                    "Quan hệ",
                    "Trạng thái");
            writeRow(
                    events,
                    0,
                    "Mã biến động",
                    "Mã cư dân",
                    "Căn nguồn",
                    "Căn đích",
                    "Loại",
                    "Từ ngày",
                    "Đến ngày",
                    "Lý do",
                    "Cán bộ",
                    "Ngày ghi");
            rows.accept(
                    r -> {
                        writeRow(
                                people,
                                people.getLastRowNum() + 1,
                                day,
                                r.residentId(),
                                r.fullName(),
                                r.cccd(),
                                r.apartmentId(),
                                r.apartmentCode(),
                                r.householdBookId(),
                                r.relationship(),
                                r.residencyStatus());
                        for (var e : r.events())
                            writeRow(
                                    events,
                                    events.getLastRowNum() + 1,
                                    e.id(),
                                    e.residentId(),
                                    e.apartmentId(),
                                    e.destinationApartmentId(),
                                    e.eventType(),
                                    e.fromDate(),
                                    e.toDate(),
                                    e.reason(),
                                    staffNames.getOrDefault(e.recordedBy(), String.valueOf(e.recordedBy())),
                                    e.createdAt());
                    });
            for (var sheet : java.util.List.of(people, events)) {
                sheet.createFreezePane(0, 1);
                sheet.setDefaultColumnWidth(18);
            }
            workbook.write(output);
            return attachment(
                    "roster-" + day + ".xlsx",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    output.toByteArray());
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static void writeRow(
            org.apache.poi.ss.usermodel.Sheet sheet, int index, Object... values) {
        var row = sheet.createRow(index);
        for (int i = 0; i < values.length; i++) {
            if (values[i] != null) row.createCell(i).setCellValue(values[i].toString());
        }
    }
}
