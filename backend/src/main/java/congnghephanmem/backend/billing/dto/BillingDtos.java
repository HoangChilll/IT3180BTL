package congnghephanmem.backend.billing.dto;

import congnghephanmem.backend.enums.CampaignStatus;
import congnghephanmem.backend.enums.FeeType;
import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.RateCategory;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.enums.VehicleStatus;
import congnghephanmem.backend.enums.VehicleType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.List;

/**
 * DTO của nhánh hóa đơn (B01–B10, V2-B01–V2-B08). Tên record trùng tên kiểu trong bảng tra cho frontend.
 *
 * <p>Body PATCH có trường được phép xóa ({@code brandModel}, {@code note}) dùng class có setter thay cho record:
 * Jackson chỉ gọi setter khi JSON có khóa đó, nên phân biệt được "không gửi" với "gửi null để xóa".
 */
public final class BillingDtos {

    private BillingDtos() {
    }

    // ---- Đơn giá (B01, B02) ----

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

    // ---- Đợt đóng góp (B03–B06) ----

    public record Campaign(
            Long id,
            String name,
            String purpose,
            String organizer,
            LocalDate startDate,
            LocalDate endDate,
            CampaignStatus status,
            Long createdBy,
            OffsetDateTime createdAt) {
    }

    public record CreateCampaign(
            String name,
            String purpose,
            String organizer,
            LocalDate startDate,
            LocalDate endDate) {
    }

    /** B06 chỉ cho phép chuyển sang {@code CLOSED}; không mở lại đợt đã đóng. */
    public enum CloseCampaign {
        CLOSED
    }

    public record UpdateCampaign(
            String name,
            String purpose,
            String organizer,
            LocalDate startDate,
            LocalDate endDate,
            CloseCampaign status) {
    }

    // ---- Hóa đơn phí (B07–B10) ----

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

    // ---- Xe (V2-B01–V2-B04) ----

    public record VehicleDetail(
            Long id,
            Long apartmentId,
            VehicleType vehicleType,
            String licensePlate,
            String ownerName,
            LocalDate registeredDate,
            String brandModel,
            LocalDate endDate,
            VehicleStatus status) {
    }

    public record CreateVehicle(
            Long apartmentId,
            VehicleType vehicleType,
            String licensePlate,
            String ownerName,
            LocalDate registeredDate,
            String brandModel) {
    }

    /** Body V2-B04. */
    public static final class UpdateVehicle {
        private String ownerName;
        private String brandModel;
        private boolean brandModelPresent;
        private VehicleStatus status;
        private LocalDate endDate;

        public void setOwnerName(String ownerName) {
            this.ownerName = ownerName;
        }

        public void setBrandModel(String brandModel) {
            this.brandModel = brandModel;
            this.brandModelPresent = true;
        }

        public void setStatus(VehicleStatus status) {
            this.status = status;
        }

        public void setEndDate(LocalDate endDate) {
            this.endDate = endDate;
        }

        public String ownerName() {
            return ownerName;
        }

        public String brandModel() {
            return brandModel;
        }

        /** {@code true} khi body có khóa {@code brandModel}, kể cả khi giá trị là {@code null}. */
        public boolean brandModelPresent() {
            return brandModelPresent;
        }

        public VehicleStatus status() {
            return status;
        }

        public LocalDate endDate() {
            return endDate;
        }
    }

    // ---- Hóa đơn thu hộ (V2-B05–V2-B08) ----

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
