package congnghephanmem.backend.controller;

import congnghephanmem.backend.dto.DebtDtos.DebtSummaryResponse;
import congnghephanmem.backend.dto.PageResponse;
import congnghephanmem.backend.dto.ReceiptDtos.CreateReceiptRequest;
import congnghephanmem.backend.dto.ReceiptDtos.ReceiptResponse;
import congnghephanmem.backend.dto.ReceiptDtos.ReceiptSummaryDto;
import congnghephanmem.backend.service.ReceiptService;
import congnghephanmem.backend.service.ReceiptService.CreateReceiptResult;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for debt lookup and receipt management (C01-C05).
 */
@RestController
@RequestMapping("/api/v1")
public class ReceiptController {

    private final ReceiptService receiptService;

    public ReceiptController(ReceiptService receiptService) {
        this.receiptService = receiptService;
    }

    /** C01: GET /api/v1/debts */
    @GetMapping("/debts")
    public ResponseEntity<DebtSummaryResponse> getDebts(
            @RequestParam String apartmentCode,
            @RequestParam YearMonth throughPeriod
    ) {
        return ResponseEntity.ok(receiptService.getDebts(apartmentCode, throughPeriod));
    }

    /** C02: POST /api/v1/receipts */
    @PostMapping("/receipts")
    public ResponseEntity<ReceiptResponse> createReceipt(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestHeader(value = "X-User-Id", required = false) Long cashierId,
            @RequestHeader(value = "X-User-Name", required = false) String cashierName,
            @RequestBody CreateReceiptRequest request
    ) {
        // TODO: lấy từ người đăng nhập khi ghép nhánh Auth
        Long effectiveCashierId = cashierId != null ? cashierId : 1L;
        // Không có X-User-Name thì dùng họ tên của cán bộ theo X-User-Id (header HTTP không mang được tiếng Việt)
        String effectiveCashierName = cashierName;
        CreateReceiptResult result = receiptService.createReceipt(
                idempotencyKey, request, effectiveCashierId, effectiveCashierName);
        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.receipt());
    }

    /** C03: GET /api/v1/receipts */
    @GetMapping("/receipts")
    public ResponseEntity<PageResponse<ReceiptSummaryDto>> listReceipts(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) String receiptNo,
            @RequestParam(required = false) Long cashierId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return ResponseEntity.ok(receiptService.listReceipts(
                apartmentId, receiptNo, cashierId, fromDate, toDate, pageable));
    }

    /** C04: GET /api/v1/receipts/{id} */
    @GetMapping("/receipts/{id}")
    public ResponseEntity<ReceiptResponse> getReceipt(@PathVariable Long id) {
        return ResponseEntity.ok(receiptService.getReceipt(id));
    }

    /** C05: GET /api/v1/receipts/{id}/pdf */
    @GetMapping("/receipts/{id}/pdf")
    public ResponseEntity<byte[]> getReceiptPdf(@PathVariable Long id) {
        byte[] pdf = receiptService.generateReceiptPdf(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(pdf.length)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"receipt-" + id + ".pdf\"")
                .body(pdf);
    }
}
