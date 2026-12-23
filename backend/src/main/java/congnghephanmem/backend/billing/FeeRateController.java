package congnghephanmem.backend.billing;

import congnghephanmem.backend.billing.dto.BillingDtos.CreateRate;
import congnghephanmem.backend.billing.dto.BillingDtos.RateRow;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.enums.RateCategory;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API đơn giá phí. */
@RestController
@RequestMapping("/api/v1")
public class FeeRateController {
    private final FeeRateService service;

    public FeeRateController(FeeRateService service) {
        this.service = service;
    }

    /** B01 */
    @GetMapping("/fee-rates")
    public PageResponse<RateRow> listRates(
            @RequestParam(required = false) RateCategory category,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate asOf,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listRates(category, asOf, Paging.of(page, size));
    }

    /** B02 */
    @PostMapping("/fee-rates")
    @ResponseStatus(HttpStatus.CREATED)
    public RateRow createRate(@RequestBody CreateRate body) {
        return service.createRate(body);
    }
}
