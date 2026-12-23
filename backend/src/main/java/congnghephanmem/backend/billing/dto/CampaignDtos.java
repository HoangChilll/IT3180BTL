package congnghephanmem.backend.billing.dto;

import congnghephanmem.backend.enums.CampaignStatus;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/** Đợt đóng góp (B03–B06). */
public final class CampaignDtos {
    private CampaignDtos() {}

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
}
