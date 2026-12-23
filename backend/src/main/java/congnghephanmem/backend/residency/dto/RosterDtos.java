package congnghephanmem.backend.residency.dto;

import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.ResidencyEventResponse;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

/** Báo cáo nhân khẩu (A26). */
public final class RosterDtos {
    private RosterDtos() {}

    public record RosterSearchRequest(
            Long apartmentId,
            @Pattern(regexp = "PERMANENT|TEMPORARY|ABSENT|MOVED_OUT") String residencyStatus,
            @Min(0) Integer page,
            @Min(1) Integer size) {}

    public record RosterRowResponse(
            Long residentId,
            String fullName,
            String cccd,
            Long apartmentId,
            String apartmentCode,
            Long householdBookId,
            String relationship,
            String residencyStatus,
            List<ResidencyEventResponse> events) {}

    public record RosterResponse(LocalDate asOf, PageResponse<RosterRowResponse> rows) {}
}
