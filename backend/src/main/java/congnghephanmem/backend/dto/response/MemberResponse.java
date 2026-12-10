package congnghephanmem.backend.dto.response;

import java.time.LocalDate;

public record MemberResponse(
        Long membershipId,
        Long residentId,
        String fullName,
        String relationship,
        LocalDate fromDate,
        LocalDate toDate) {}
