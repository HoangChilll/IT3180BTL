package congnghephanmem.backend.billing.dto;

import congnghephanmem.backend.enums.RateCategory;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/** Đơn giá (B01, B02). */
public final class FeeRateDtos {
    private FeeRateDtos() {}

    public record RateRow(
            Long id,
            RateCategory category,
            BigDecimal unitPrice,
            LocalDate effectiveDate,
            String decisionNo,
            String note,
            Long updatedBy,
            OffsetDateTime updatedAt) {
    }

    public record CreateRate(
            RateCategory category,
            BigDecimal unitPrice,
            LocalDate effectiveDate,
            String decisionNo,
            String note) {
    }
}
