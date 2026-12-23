package congnghephanmem.backend.residency.dto;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.entity.ResidencyEvent;
import java.time.LocalDate;
import java.time.OffsetDateTime;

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
