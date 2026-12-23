package congnghephanmem.backend.collection.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTOs for C01 GET /api/v1/debts.
 */
public final class DebtDtos {
    private DebtDtos() {}

    public record DebtLineDto(
            String sourceKind,
            Long sourceId,
            String period,
            String label,
            BigDecimal amount,
            BigDecimal paidAmount,
            BigDecimal outstanding,
            String status
    ) {}

    public record DebtSummaryResponse(
            Long apartmentId,
            String apartmentCode,
            String representativeName,
            BigDecimal area,
            String throughPeriod,
            List<DebtLineDto> items,
            BigDecimal totalOutstanding
    ) {}
}
