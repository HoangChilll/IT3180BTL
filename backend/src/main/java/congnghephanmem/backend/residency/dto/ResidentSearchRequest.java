package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;

public record ResidentSearchRequest(
        String q,
        Long apartmentId,
        Long householdBookId,
        @Pattern(regexp = "PERMANENT|TEMPORARY|ABSENT|MOVED_OUT") String residencyStatus,
        @Min(0) Integer page,
        @Min(1) Integer size) {}
