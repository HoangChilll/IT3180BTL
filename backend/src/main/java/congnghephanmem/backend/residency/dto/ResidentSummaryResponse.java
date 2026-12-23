package congnghephanmem.backend.residency.dto;

import java.time.LocalDate;

public record ResidentSummaryResponse(
        Long id,
        Long apartmentId,
        String fullName,
        String cccd,
        LocalDate dob,
        String gender,
        String relationship,
        String residencyStatus) {}
