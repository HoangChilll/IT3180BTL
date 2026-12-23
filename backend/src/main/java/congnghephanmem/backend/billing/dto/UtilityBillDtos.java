package congnghephanmem.backend.billing.dto;

import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.UtilityType;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.YearMonth;

/**
 * Hóa đơn thu hộ (V2-B05–V2-B08).
 *
 * <p>{@link UpdateUtility} là class có setter: Jackson chỉ gọi setter khi JSON có khóa đó, nên phân biệt được
 * "không gửi" với "gửi null để xóa".
 */
public final class UtilityBillDtos {
    private UtilityBillDtos() {}

    public record UtilityDetail(
            Long id,
            Long apartmentId,
            YearMonth period,
            UtilityType utilityType,
            String provider,
            BigDecimal amount,
            BigDecimal paidAmount,
            BigDecimal outstanding,
            PaymentStatus status,
            String note,
            OffsetDateTime createdAt) {
    }

    public record CreateUtility(
            Long apartmentId,
            YearMonth period,
            UtilityType utilityType,
            String provider,
            BigDecimal amount,
            String note) {
    }

    /** Body V2-B08. */
    public static final class UpdateUtility {
        private String provider;
        private BigDecimal amount;
        private String note;
        private boolean notePresent;

        public void setProvider(String provider) {
            this.provider = provider;
        }

        public void setAmount(BigDecimal amount) {
            this.amount = amount;
        }

        public void setNote(String note) {
            this.note = note;
            this.notePresent = true;
        }

        public String provider() {
            return provider;
        }

        public BigDecimal amount() {
            return amount;
        }

        public String note() {
            return note;
        }

        /** {@code true} khi body có khóa {@code note}, kể cả khi giá trị là {@code null}. */
        public boolean notePresent() {
            return notePresent;
        }
    }
}
