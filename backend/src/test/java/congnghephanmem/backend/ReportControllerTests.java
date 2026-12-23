package congnghephanmem.backend;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import congnghephanmem.backend.controller.ReportController;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.dto.ReportDtos.ApartmentBalanceReportResponse;
import congnghephanmem.backend.dto.ReportDtos.BalanceRowDto;
import congnghephanmem.backend.dto.ReportDtos.CollectionBucketDto;
import congnghephanmem.backend.dto.ReportDtos.CollectionReportResponse;
import congnghephanmem.backend.dto.ReportDtos.DonationReportResponse;
import congnghephanmem.backend.dto.ReportDtos.DonorApartmentDto;
import congnghephanmem.backend.dto.ReportDtos.DonorRowDto;
import congnghephanmem.backend.service.ReportService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** Kiểm tra tầng web của ReportController (C06-C08): định dạng json/pdf/xlsx và phân trang khi xuất file. */
@WebMvcTest(ReportController.class)
@AutoConfigureMockMvc(addFilters = false)
class ReportControllerTests {

    private static final String XLSX_MIME =
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ReportService reportService;

    @Test
    void collectionsReportReturnsJsonByDefault() throws Exception {
        CollectionReportResponse report = new CollectionReportResponse(
                "2026-11",
                "2026-12",
                "month",
                LocalDate.of(2026, 12, 20),
                List.of(new CollectionBucketDto(
                        "2026-12",
                        new BigDecimal("1000000"),
                        new BigDecimal("750000"),
                        new BigDecimal("250000"),
                        new BigDecimal("75.00"),
                        new BigDecimal("750000"),
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        new BigDecimal("750000"))));
        when(reportService.getCollectionsReport(
                YearMonth.of(2026, 11), YearMonth.of(2026, 12), "month", null, null, null))
                .thenReturn(report);

        mvc.perform(get("/api/v1/reports/collections")
                        .param("fromPeriod", "2026-11")
                        .param("toPeriod", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.groupBy").value("month"))
                .andExpect(jsonPath("$.rows[0].bucket").value("2026-12"))
                .andExpect(jsonPath("$.rows[0].collectionPercent").value(75.00));
    }

    @Test
    void collectionsReportRejectsUnsupportedFormat() throws Exception {
        mvc.perform(get("/api/v1/reports/collections")
                        .param("fromPeriod", "2026-11")
                        .param("toPeriod", "2026-12")
                        .param("format", "csv"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_FORMAT"));

        verifyNoInteractions(reportService);
    }

    @Test
    void apartmentBalancesUsesPagedQueryForJsonAndUnpagedForXlsxExport() throws Exception {
        ApartmentBalanceReportResponse jsonReport = new ApartmentBalanceReportResponse(
                "2026-12",
                LocalDate.of(2026, 12, 20),
                new PageResponse<>(
                        List.of(new BalanceRowDto(
                                1L, "P501", (short) 5, "2PN",
                                new BigDecimal("755000"), BigDecimal.ZERO, new BigDecimal("755000"), "UNPAID")),
                        0, 20, 1, 1),
                new BigDecimal("755000"),
                BigDecimal.ZERO,
                new BigDecimal("755000"));
        when(reportService.getApartmentBalancesReport(
                eq(YearMonth.of(2026, 12)), isNull(), isNull(), isNull(), isNull(), eq(PageRequest.of(0, 20))))
                .thenReturn(jsonReport);

        mvc.perform(get("/api/v1/reports/apartment-balances").param("period", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows.items[0].apartmentCode").value("P501"))
                .andExpect(jsonPath("$.totalOutstanding").value(755000));

        byte[] xlsxBytes = new byte[] {0x50, 0x4B, 0x03, 0x04};
        when(reportService.getApartmentBalancesReport(
                eq(YearMonth.of(2026, 12)), isNull(), isNull(), isNull(), isNull(), eq(Pageable.unpaged())))
                .thenReturn(jsonReport);
        when(reportService.exportBalances(jsonReport, "xlsx")).thenReturn(xlsxBytes);

        mvc.perform(get("/api/v1/reports/apartment-balances")
                        .param("period", "2026-12")
                        .param("format", "xlsx"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(XLSX_MIME))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"apartment-balances.xlsx\""))
                .andExpect(content().bytes(xlsxBytes));

        verify(reportService).getApartmentBalancesReport(
                YearMonth.of(2026, 12), null, null, null, null, Pageable.unpaged());
    }

    @Test
    void donationsReportExportsPdfAttachment() throws Exception {
        DonationReportResponse report = new DonationReportResponse(
                1L,
                "Quỹ khuyến học",
                "bulletin",
                List.of(new DonorRowDto(
                        "P501", "Nguyễn Văn A",
                        OffsetDateTime.of(2026, 12, 10, 10, 0, 0, 0, ZoneOffset.ofHours(7)),
                        new BigDecimal("500000"))),
                List.of(new DonorApartmentDto("P501", new BigDecimal("500000"))),
                new BigDecimal("500000"));
        byte[] pdfBytes = "%PDF-1.4\n".getBytes();
        when(reportService.getDonationsReport(1L, "public")).thenReturn(report);
        when(reportService.exportDonations(any(), eq("pdf"))).thenReturn(pdfBytes);

        mvc.perform(get("/api/v1/reports/donations")
                        .param("campaignId", "1")
                        .param("audience", "bulletin")
                        .param("format", "pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"donations.pdf\""))
                .andExpect(content().bytes(pdfBytes));
    }
}
