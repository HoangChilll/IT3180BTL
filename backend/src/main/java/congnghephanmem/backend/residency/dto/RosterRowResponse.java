package congnghephanmem.backend.residency.dto;

import java.util.List;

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
