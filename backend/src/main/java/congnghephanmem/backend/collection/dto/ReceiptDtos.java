package congnghephanmem.backend.collection.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * DTOs for C02-C05 receipt endpoints.
 */
public final class ReceiptDtos {
    private ReceiptDtos() {}

    public record PaymentLineInput(
            String sourceKind,
            Long sourceId,
            BigDecimal amount
    ) {}

    public record CreateReceiptRequest(
            Long apartmentId,
            String payerName,
            String paymentMethod,
            List<PaymentLineInput> items,
            Boolean allowPublicDisclosure,
            String note
    ) {}

    public record ReceiptLineDto(
            Long id,
            String sourceKind,
            Long sourceId,
            String description,
            String period,
            String provider,
            BigDecimal amount
    ) {}

    public record ReceiptResponse(
            Long id,
            String receiptNo,
            Long apartmentId,
            String apartmentCode,
            String payerName,
            String paymentMethod,
            OffsetDateTime paymentDate,
            Long cashierId,
            String cashierName,
            BigDecimal totalAmount,
            String note,
            boolean allowPublicDisclosure,
            List<ReceiptLineDto> items
    ) {}

    public record ReceiptSummaryDto(
            Long id,
            String receiptNo,
            Long apartmentId,
            String apartmentCode,
            String payerName,
            String paymentMethod,
            OffsetDateTime paymentDate,
            Long cashierId,
            String cashierName,
            BigDecimal totalAmount
    ) {}
}
