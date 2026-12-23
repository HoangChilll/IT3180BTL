package congnghephanmem.backend.billing;

import congnghephanmem.backend.billing.dto.InvoiceDtos.BillingPeriodRequest;
import congnghephanmem.backend.billing.dto.InvoiceDtos.GenerationResult;
import congnghephanmem.backend.billing.dto.InvoiceDtos.InvoiceDetail;
import congnghephanmem.backend.billing.dto.InvoiceDtos.InvoiceRow;
import congnghephanmem.backend.billing.dto.InvoiceDtos.Statement;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.enums.FeeType;
import congnghephanmem.backend.enums.PaymentStatus;
import java.time.YearMonth;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** API hóa đơn phí và bảng kê. */
@RestController
@RequestMapping("/api/v1")
public class InvoiceController {
    private final InvoiceService service;

    public InvoiceController(InvoiceService service) {
        this.service = service;
    }

    /** B07 */
    @PostMapping("/fee-invoices/generate")
    public GenerationResult generateInvoices(@RequestBody BillingPeriodRequest body) {
        return service.generateInvoices(body.period());
    }

    /** B08 */
    @GetMapping("/fee-invoices")
    public PageResponse<InvoiceRow> listInvoices(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) YearMonth period,
            @RequestParam(required = false) FeeType feeType,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listInvoices(apartmentId, period, feeType, status, Paging.of(page, size));
    }

    /** B09 */
    @GetMapping("/fee-invoices/{id}")
    public InvoiceDetail getInvoice(@PathVariable long id) {
        return service.getInvoice(id);
    }

    /** B10 */
    @GetMapping("/fee-statements")
    public Statement getStatement(@RequestParam long apartmentId, @RequestParam YearMonth period) {
        return service.getStatement(apartmentId, period);
    }
}
