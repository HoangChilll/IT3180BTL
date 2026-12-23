package congnghephanmem.backend.collection;

import congnghephanmem.backend.collection.ReceiptService.CreateReceiptResult;
import congnghephanmem.backend.collection.dto.ReceiptDtos.CreateReceiptRequest;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptResponse;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptSummaryDto;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.security.CurrentStaff;
import java.time.LocalDate;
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

/** API lập, tra cứu và in phiếu thu. */
@RestController
@RequestMapping("/api/v1")
public class ReceiptController {
    private final ReceiptService receiptService;
    private final CurrentStaff currentStaff;

    public ReceiptController(ReceiptService receiptService, CurrentStaff currentStaff) {
        this.receiptService = receiptService;
        this.currentStaff = currentStaff;
    }

    /** C02: POST /api/v1/receipts */
    @PostMapping("/receipts")
    public ResponseEntity<ReceiptResponse> createReceipt(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @RequestBody CreateReceiptRequest request
    ) {
        // Người thu luôn là cán bộ đang đăng nhập
        CreateReceiptResult result = receiptService.createReceipt(idempotencyKey, request, currentStaff.id());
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
        Pageable pageable = Paging.of(page, size);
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
