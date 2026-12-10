package congnghephanmem.backend.dto.response;

import congnghephanmem.backend.entity.HouseholdBook;

import java.time.LocalDate;

public record HouseholdBookSummaryResponse(
        Long id,
        String bookNo,
        Long apartmentId,
        LocalDate issuedOn,
        LocalDate closedOn,
        Long sourceBookId) {
    public static HouseholdBookSummaryResponse of(HouseholdBook b) {
        return new HouseholdBookSummaryResponse(
                b.id, b.bookNo, b.apartmentId, b.issuedOn, b.closedOn, b.sourceBookId);
    }
}
