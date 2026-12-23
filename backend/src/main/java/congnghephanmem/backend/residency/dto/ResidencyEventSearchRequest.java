package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;

public record ResidencyEventSearchRequest(
        Long residentId,
        Long apartmentId,
        @Pattern(regexp = "MOVE|ABSENT|TEMPORARY") String eventType,
        @Min(0) Integer page,
        @Min(1) Integer size) {}
