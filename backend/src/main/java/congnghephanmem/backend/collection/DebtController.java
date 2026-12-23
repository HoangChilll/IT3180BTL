package congnghephanmem.backend.collection;

import congnghephanmem.backend.collection.dto.DebtDtos.DebtSummaryResponse;
import java.time.YearMonth;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** API tra công nợ. */
@RestController
@RequestMapping("/api/v1")
public class DebtController {
    private final DebtService debts;

    public DebtController(DebtService debts) {
        this.debts = debts;
    }

    /** C01: GET /api/v1/debts */
    @GetMapping("/debts")
    public ResponseEntity<DebtSummaryResponse> getDebts(
            @RequestParam String apartmentCode,
            @RequestParam YearMonth throughPeriod
    ) {
        return ResponseEntity.ok(debts.getDebts(apartmentCode, throughPeriod));
    }
}
