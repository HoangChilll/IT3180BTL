package congnghephanmem.backend.dto.response;

import congnghephanmem.backend.entity.RepresentativeHistory;

import java.time.LocalDate;

public record RepresentativeResponse(
        Long id,
        Long apartmentId,
        String residentName,
        String cccd,
        String phone,
        LocalDate effectiveDate,
        LocalDate endDate,
        String note,
        Long updatedBy) {
    public static RepresentativeResponse of(RepresentativeHistory r) {
        return new RepresentativeResponse(
                r.id,
                r.apartmentId,
                r.residentName,
                r.cccd,
                r.phone,
                r.effectiveDate,
                r.endDate,
                r.note,
                r.updatedBy);
    }
}
