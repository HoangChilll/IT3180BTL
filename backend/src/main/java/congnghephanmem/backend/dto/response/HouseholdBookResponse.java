package congnghephanmem.backend.dto.response;

import java.time.LocalDate;
import java.util.List;

public record HouseholdBookResponse(
        Long id,
        String bookNo,
        Long apartmentId,
        LocalDate issuedOn,
        LocalDate closedOn,
        Long sourceBookId,
        LocalDate asOf,
        RepresentativeResponse representative,
        List<MemberResponse> members) {}
