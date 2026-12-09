package congnghephanmem.backend.dto.request;

import java.time.YearMonth;
import java.util.Objects;

public record BillingPeriodRequest(YearMonth period) {
    public BillingPeriodRequest {
        Objects.requireNonNull(period, "period is required");
    }
}
