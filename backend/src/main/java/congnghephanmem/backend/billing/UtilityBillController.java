package congnghephanmem.backend.billing;

import congnghephanmem.backend.billing.dto.UtilityBillDtos.CreateUtility;
import congnghephanmem.backend.billing.dto.UtilityBillDtos.UpdateUtility;
import congnghephanmem.backend.billing.dto.UtilityBillDtos.UtilityDetail;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.UtilityType;
import java.time.YearMonth;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API hóa đơn thu hộ. */
@RestController
@RequestMapping("/api/v1")
public class UtilityBillController {
    private final UtilityBillService service;

    public UtilityBillController(UtilityBillService service) {
        this.service = service;
    }

    /** V2-B05 */
    @GetMapping("/utility-bills")
    public PageResponse<UtilityDetail> listUtilityBills(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) YearMonth period,
            @RequestParam(required = false) UtilityType utilityType,
            @RequestParam(required = false) String provider,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listUtilityBills(apartmentId, period, utilityType, provider, status,
                Paging.of(page, size));
    }

    /** V2-B06 */
    @PostMapping("/utility-bills")
    @ResponseStatus(HttpStatus.CREATED)
    public UtilityDetail createUtilityBill(@RequestBody CreateUtility body) {
        return service.createUtilityBill(body);
    }

    /** V2-B07 */
    @GetMapping("/utility-bills/{id}")
    public UtilityDetail getUtilityBill(@PathVariable long id) {
        return service.getUtilityBill(id);
    }

    /** V2-B08 */
    @PatchMapping("/utility-bills/{id}")
    public UtilityDetail updateUtilityBill(@PathVariable long id, @RequestBody UpdateUtility body) {
        return service.updateUtilityBill(id, body);
    }
}
