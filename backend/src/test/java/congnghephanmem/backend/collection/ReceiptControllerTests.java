package congnghephanmem.backend.collection;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import congnghephanmem.backend.collection.ReceiptService.CreateReceiptResult;
import congnghephanmem.backend.collection.dto.DebtDtos.DebtLineDto;
import congnghephanmem.backend.collection.dto.DebtDtos.DebtSummaryResponse;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptLineDto;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptResponse;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptSummaryDto;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.security.CurrentStaff;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** Kiểm tra tầng web của ReceiptController (C01-C05): mapping tham số, header và mã trạng thái HTTP. */
@WebMvcTest({ReceiptController.class, DebtController.class})
@AutoConfigureMockMvc(addFilters = false)
class ReceiptControllerTests {

    private static final OffsetDateTime SAMPLE_TIME = OffsetDateTime.of(2026, 12, 10, 9, 30, 0, 0, ZoneOffset.ofHours(7));

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private DebtService debtService;

    @MockitoBean
    private ReceiptService receiptService;

    @MockitoBean
    private CurrentStaff currentStaff;

    @Test
    void getDebtsReturnsApartmentDebtSummary() throws Exception {
        DebtSummaryResponse response = new DebtSummaryResponse(
                1L,
                "P501",
                "Nguyễn Văn A",
                new BigDecimal("75.50"),
                "2026-12",
                List.of(new DebtLineDto(
                        "INVOICE",
                        10L,
                        "2026-12",
                        "Phí quản lý 12/2026",
                        new BigDecimal("755000"),
                        BigDecimal.ZERO,
                        new BigDecimal("755000"),
                        "UNPAID")),
                new BigDecimal("755000"));
        when(debtService.getDebts("P501", YearMonth.of(2026, 12))).thenReturn(response);

        mvc.perform(get("/api/v1/debts")
                        .param("apartmentCode", "P501")
                        .param("throughPeriod", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentCode").value("P501"))
                .andExpect(jsonPath("$.throughPeriod").value("2026-12"))
                .andExpect(jsonPath("$.totalOutstanding").value(755000))
                .andExpect(jsonPath("$.items[0].sourceKind").value("INVOICE"));
    }

    @Test
    void createReceiptReturns201AndUsesSignedInCashier() throws Exception {
        ReceiptResponse receipt = sampleReceiptResponse(101L, "PT-202612-0001");
        when(currentStaff.id()).thenReturn(3L);
        when(receiptService.createReceipt(eq("11111111-1111-4111-8111-111111111111"), any(), eq(3L)))
                .thenReturn(new CreateReceiptResult(receipt, true));

        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", "11111111-1111-4111-8111-111111111111")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "apartmentId": 1,
                                  "payerName": "Nguyễn Văn A",
                                  "paymentMethod": "CASH",
                                  "items": [{"sourceKind": "INVOICE", "sourceId": 10, "amount": 755000}]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.receiptNo").value("PT-202612-0001"))
                .andExpect(jsonPath("$.totalAmount").value(755000));
    }

    @Test
    void createReceiptReturns200OnIdempotentReplayAndIgnoresUserIdHeader() throws Exception {
        ReceiptResponse receipt = sampleReceiptResponse(101L, "PT-202612-0001");
        when(currentStaff.id()).thenReturn(3L);
        when(receiptService.createReceipt(
                eq("22222222-2222-4222-8222-222222222222"), any(), eq(3L)))
                .thenReturn(new CreateReceiptResult(receipt, false));

        mvc.perform(post("/api/v1/receipts")
                        .header("Idempotency-Key", "22222222-2222-4222-8222-222222222222")
                        .header("X-User-Id", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "apartmentId": 1,
                                  "payerName": "Nguyễn Văn A",
                                  "paymentMethod": "BANK_TRANSFER",
                                  "items": [{"sourceKind": "INVOICE", "sourceId": 10, "amount": 755000}]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(101));
    }

    @Test
    void listReceiptsClampsPaginationAndPassesDateFilters() throws Exception {
        PageResponse<ReceiptSummaryDto> page = new PageResponse<>(
                List.of(new ReceiptSummaryDto(
                        101L, "PT-202612-0001", 1L, "P501", "Nguyễn Văn A",
                        "CASH", SAMPLE_TIME, 3L, "Hoàng Lan Anh", new BigDecimal("755000"))),
                0, 100, 1, 1);
        when(receiptService.listReceipts(
                eq(1L), eq("PT-202612"), eq(3L),
                eq(LocalDate.of(2026, 12, 1)), eq(LocalDate.of(2026, 12, 31)),
                eq(PageRequest.of(0, 100))))
                .thenReturn(page);

        mvc.perform(get("/api/v1/receipts")
                        .param("apartmentId", "1")
                        .param("receiptNo", "PT-202612")
                        .param("cashierId", "3")
                        .param("fromDate", "2026-12-01")
                        .param("toDate", "2026-12-31")
                        .param("page", "-5")
                        .param("size", "999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].receiptNo").value("PT-202612-0001"))
                .andExpect(jsonPath("$.size").value(100));

        verify(receiptService).listReceipts(
                1L, "PT-202612", 3L,
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31),
                PageRequest.of(0, 100));
    }

    @Test
    void getReceiptReturns404WhenNotFound() throws Exception {
        when(receiptService.getReceipt(999L))
                .thenThrow(new ApiException(HttpStatus.NOT_FOUND, "RECEIPT_NOT_FOUND", "Không tìm thấy phiếu thu"));

        mvc.perform(get("/api/v1/receipts/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RECEIPT_NOT_FOUND"));
    }

    @Test
    void getReceiptPdfReturnsInlinePdfBytes() throws Exception {
        byte[] pdfBytes = "%PDF-1.4\n".getBytes();
        when(receiptService.generateReceiptPdf(101L)).thenReturn(pdfBytes);

        mvc.perform(get("/api/v1/receipts/101/pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"receipt-101.pdf\""))
                .andExpect(content().bytes(pdfBytes));
    }

    private static ReceiptResponse sampleReceiptResponse(Long id, String receiptNo) {
        return new ReceiptResponse(
                id,
                receiptNo,
                1L,
                "P501",
                "Nguyễn Văn A",
                "CASH",
                SAMPLE_TIME,
                1L,
                "Quản trị mẫu",
                new BigDecimal("755000"),
                null,
                false,
                List.of(new ReceiptLineDto(
                        1L, "INVOICE", 10L, "Phí quản lý 12/2026", "2026-12", null, new BigDecimal("755000"))));
    }
}
