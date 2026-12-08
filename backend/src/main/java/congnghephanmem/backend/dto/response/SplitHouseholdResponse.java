package congnghephanmem.backend.dto.response;

import java.time.LocalDate;
import java.util.List;

public record SplitHouseholdResponse(
        long sourceBookId,
        long newBookId,
        long targetApartmentId,
        LocalDate effectiveDate,
        List<Long> movedResidentIds) {}
