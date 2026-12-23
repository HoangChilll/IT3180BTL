package congnghephanmem.backend.billing.dto;

import congnghephanmem.backend.enums.FeeType;
import congnghephanmem.backend.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Objects;

/** Hóa đơn phí và bảng kê (B07–B10). */
public final class InvoiceDtos {
    private InvoiceDtos() {}

    public record BillingPeriodRequest(YearMonth period) {
        public BillingPeriodRequest {
            Objects.requireNonNull(period, "period is required");
        }
    }

    public record GenerationResult(YearMonth period, int createdCount, int skippedCount) {
    }

    public record InvoiceRow(
            Long id,
            Long apartmentId,
            String apartmentCode,
            YearMonth period,
            FeeType feeType,
            String title,
            BigDecimal amount,
            BigDecimal paidAmount,
            BigDecimal outstanding,
            PaymentStatus status) {
    }

    public record InvoiceLine(
            Long id,
            Long rateId,
            String description,
            BigDecimal quantity,
            String unitLabel,
            BigDecimal unitPrice,
            BigDecimal amount) {
    }

    public record InvoiceDetail(
            Long id,
            Long apartmentId,
            String apartmentCode,
            YearMonth period,
            FeeType feeType,
            String title,
            BigDecimal amount,
            BigDecimal paidAmount,
            BigDecimal outstanding,
            PaymentStatus status,
            BigDecimal areaSnapshot,
            Long generatedBy,
            OffsetDateTime generatedAt,
            List<InvoiceLine> lines) {
    }

    public record Statement(
            Long apartmentId,
            String apartmentCode,
            YearMonth period,
            List<InvoiceRow> invoices,
            BigDecimal totalAmount,
            BigDecimal totalPaid,
            BigDecimal totalOutstanding) {
    }
}
