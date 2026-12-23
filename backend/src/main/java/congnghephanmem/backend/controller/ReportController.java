package congnghephanmem.backend.controller;

import congnghephanmem.backend.dto.ReportDtos.ApartmentBalanceReportResponse;
import congnghephanmem.backend.dto.ReportDtos.CollectionReportResponse;
import congnghephanmem.backend.dto.ReportDtos.DonationReportResponse;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.service.ReportService;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for collection, apartment balance, and donation reports (C06-C08).
 */
@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private static final MediaType XLSX_MEDIA_TYPE = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    /** C06: GET /api/v1/reports/collections */
    @GetMapping("/collections")
    public ResponseEntity<?> getCollectionsReport(
            @RequestParam YearMonth fromPeriod,
            @RequestParam YearMonth toPeriod,
            @RequestParam(defaultValue = "month") String groupBy,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf,
            @RequestParam(required = false) Short floor,
            @RequestParam(required = false) String apartmentType,
            @RequestParam(defaultValue = "json") String format
    ) {
        checkFormat(format);
        CollectionReportResponse report = reportService.getCollectionsReport(
                fromPeriod, toPeriod, groupBy, asOf, floor, apartmentType);
        if ("pdf".equalsIgnoreCase(format) || "xlsx".equalsIgnoreCase(format)) {
            return buildFileResponse(reportService.exportCollections(report, format), "collections", format);
        }
        return ResponseEntity.ok(report);
    }

    /** C07: GET /api/v1/reports/apartment-balances */
    @GetMapping("/apartment-balances")
    public ResponseEntity<?> getApartmentBalancesReport(
            @RequestParam YearMonth period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf,
            @RequestParam(required = false) Short floor,
            @RequestParam(required = false) String apartmentType,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "json") String format,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        checkFormat(format);
        boolean exporting = "pdf".equalsIgnoreCase(format) || "xlsx".equalsIgnoreCase(format);
        // File xuất chứa mọi căn khớp bộ lọc, không chỉ trang đang xem.
        Pageable pageable = exporting
                ? Pageable.unpaged()
                : PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        ApartmentBalanceReportResponse report = reportService.getApartmentBalancesReport(
                period, asOf, floor, apartmentType, status, pageable);
        if (exporting) {
            return buildFileResponse(reportService.exportBalances(report, format), "apartment-balances", format);
        }
        return ResponseEntity.ok(report);
    }

    /** C08: GET /api/v1/reports/donations */
    @GetMapping("/donations")
    public ResponseEntity<?> getDonationsReport(
            @RequestParam Long campaignId,
            @RequestParam(defaultValue = "internal") String audience,
            @RequestParam(defaultValue = "json") String format
    ) {
        checkFormat(format);
        DonationReportResponse report = reportService.getDonationsReport(campaignId, audience);
        if ("pdf".equalsIgnoreCase(format) || "xlsx".equalsIgnoreCase(format)) {
            return buildFileResponse(reportService.exportDonations(report, format), "donations", format);
        }
        return ResponseEntity.ok(report);
    }

    private static void checkFormat(String format) {
        if (!"json".equalsIgnoreCase(format) && !"pdf".equalsIgnoreCase(format) && !"xlsx".equalsIgnoreCase(format)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FORMAT", "format chỉ nhận json, pdf hoặc xlsx");
        }
    }

    private ResponseEntity<byte[]> buildFileResponse(byte[] content, String baseName, String format) {
        boolean isXlsx = "xlsx".equalsIgnoreCase(format);
        MediaType mediaType = isXlsx ? XLSX_MEDIA_TYPE : MediaType.APPLICATION_PDF;
        String ext = isXlsx ? "xlsx" : "pdf";
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + baseName + "." + ext + "\"")
                .body(content);
    }
}
