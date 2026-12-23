package congnghephanmem.backend.residency.dto;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.entity.ResidencyEvent;
import congnghephanmem.backend.residency.dto.HouseholdDtos.RepresentativeRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/** Tạm trú, tạm vắng, chuyển đi (A22–A24). */
public final class ResidencyEventDtos {
    private ResidencyEventDtos() {}

    public record ResidencyEventSearchRequest(
            Long residentId,
            Long apartmentId,
            @Pattern(regexp = "MOVE|ABSENT|TEMPORARY") String eventType,
            @Min(0) Integer page,
            @Min(1) Integer size) {}

    public record ResidencyEventResponse(
            Long id,
            Long residentId,
            Long apartmentId,
            Long destinationApartmentId,
            String eventType,
            LocalDate fromDate,
            LocalDate toDate,
            String reason,
            Long recordedBy,
            OffsetDateTime createdAt) {
        public static ResidencyEventResponse of(ResidencyEvent event) {
            return new ResidencyEventResponse(
                    event.id,
                    event.residentId,
                    event.apartmentId,
                    event.destinationApartmentId,
                    event.eventType,
                    event.fromDate,
                    event.toDate,
                    event.reason,
                    event.recordedBy,
                    VnTime.fromUtc(event.createdAt));
        }
    }

    public record CreateResidencyEventRequest(
            @NotBlank @Pattern(regexp = "TEMPORARY|ABSENT|MOVE") String eventType,
            @NotNull LocalDate fromDate,
            @NotBlank @Size(max = 500) String reason,
            LocalDate toDate,
            Long destinationApartmentId,
            @Pattern(regexp = "HEAD|SPOUSE|CHILD|PARENT|OTHER") String destinationRelationship,
            @Valid RepresentativeRequest replacementRepresentative) {}

    public record EndResidencyEventRequest(@NotNull LocalDate toDate) {}
}
