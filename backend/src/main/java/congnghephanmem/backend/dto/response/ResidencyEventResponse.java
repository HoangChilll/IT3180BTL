package congnghephanmem.backend.dto.response;

import congnghephanmem.backend.entity.ResidencyEvent;

import java.time.LocalDate;
import java.time.LocalDateTime;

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
        LocalDateTime createdAt) {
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
                event.createdAt);
    }
}
