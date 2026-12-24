package congnghephanmem.backend.report;

import congnghephanmem.backend.common.export.ExcelExporter;
import congnghephanmem.backend.common.export.PdfExporter;
import congnghephanmem.backend.common.export.PrintFormat;
import congnghephanmem.backend.report.dto.ReportDtos.ApartmentBalanceReportResponse;
import congnghephanmem.backend.report.dto.ReportDtos.BalanceRowDto;
import congnghephanmem.backend.report.dto.ReportDtos.CollectionBucketDto;
import congnghephanmem.backend.report.dto.ReportDtos.CollectionReportResponse;
import congnghephanmem.backend.report.dto.ReportDtos.DonationReportResponse;
import congnghephanmem.backend.report.dto.ReportDtos.DonorRowDto;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Xuất báo cáo ra PDF hoặc Excel. */
final class ReportExporter {
    private static final DateTimeFormatter PRINT_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    /** Tên trạng thái công nợ in trên file xuất. */
    private static final Map<String, String> BALANCE_LABELS = Map.of(
            "NOT_BILLED", "Chưa lập hóa đơn",
            "UNPAID", "Chưa nộp",
            "PARTIAL", "Nộp một phần",
            "PAID", "Đã nộp đủ");

    private ReportExporter() {}

    static byte[] exportCollections(CollectionReportResponse report, String format) {
        List<Object> headers = List.of("Kỳ", "Phải thu", "Đã phân bổ", "Còn nợ", "Tỷ lệ thu (%)", "Thu phí", "Thu hộ", "Đóng góp", "Tổng thực thu");
        List<List<Object>> rows = new ArrayList<>();
        rows.add(headers);
        for (CollectionBucketDto r : report.rows()) {
            rows.add(List.of(
                    r.bucket(),
                    r.billed(),
                    r.allocatedToInvoices(),
                    r.outstanding(),
                    r.collectionPercent() == null ? "" : r.collectionPercent(),
                    r.cashFees(),
                    r.cashUtilities(),
                    r.cashDonations(),
                    r.cashTotal()
            ));
        }
        return exportTable("Báo cáo thu tiền " + PrintFormat.period(report.fromPeriod())
                + " đến " + PrintFormat.period(report.toPeriod())
                + " (chốt " + PrintFormat.date(report.asOf()) + ")", "Collections", rows, format);
    }

    static byte[] exportBalances(ApartmentBalanceReportResponse report, String format) {
        List<Object> headers = List.of("Căn hộ", "Tầng", "Loại", "Phải thu", "Đã nộp", "Còn nợ", "Trạng thái");
        List<List<Object>> rows = new ArrayList<>();
        rows.add(headers);
        for (BalanceRowDto r : report.rows().items()) {
            rows.add(List.of(
                    r.apartmentCode(),
                    r.floor(),
                    r.apartmentType(),
                    r.billed(),
                    r.paidAmount(),
                    r.outstanding(),
                    BALANCE_LABELS.get(r.status())
            ));
        }
        rows.add(List.of("Tổng cộng", "", "",
                report.totalBilled(),
                report.totalPaid(),
                report.totalOutstanding(),
                ""));
        return exportTable("Công nợ căn hộ kỳ " + PrintFormat.period(report.period()) + " (chốt " + PrintFormat.date(report.asOf()) + ")",
                "Balances", rows, format);
    }

    static byte[] exportDonations(DonationReportResponse report, String format) {
        List<Object> headers = List.of("Căn hộ", "Người nộp", "Ngày nộp", "Số tiền");
        List<List<Object>> rows = new ArrayList<>();
        rows.add(headers);
        for (DonorRowDto r : report.entries()) {
            rows.add(List.of(
                    r.apartmentCode(),
                    r.payerName(),
                    r.paymentDate().format(PRINT_TIME),
                    r.amount()
            ));
        }
        rows.add(List.of("Tổng cộng", "", "", report.totalAmount()));
        return exportTable("Đóng góp: " + report.campaignName(), "Donations", rows, format);
    }

    private static byte[] exportTable(String title, String sheetName, List<List<Object>> rows, String format) {
        if ("xlsx".equalsIgnoreCase(format)) {
            return ExcelExporter.toXlsx(sheetName, rows);
        }
        return PdfExporter.toPdfTable(title, rows);
    }
}
