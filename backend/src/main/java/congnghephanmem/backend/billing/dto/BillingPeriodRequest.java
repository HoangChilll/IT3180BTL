package congnghephanmem.backend.billing.dto;

import java.time.YearMonth;
import java.util.Objects;

public record BillingPeriodRequest(YearMonth period) {
    public BillingPeriodRequest {
        Objects.requireNonNull(period, "period is required");
    }
}
