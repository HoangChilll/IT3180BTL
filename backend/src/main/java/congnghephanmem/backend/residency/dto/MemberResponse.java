package congnghephanmem.backend.residency.dto;

import java.time.LocalDate;

public record MemberResponse(
        Long membershipId,
        Long residentId,
        String fullName,
        String relationship,
        LocalDate fromDate,
        LocalDate toDate) {}
