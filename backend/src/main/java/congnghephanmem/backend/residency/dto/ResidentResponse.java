package congnghephanmem.backend.residency.dto;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.entity.Resident;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record ResidentResponse(
        Long id,
        Long apartmentId,
        String fullName,
        String cccd,
        LocalDate dob,
        String gender,
        String relationship,
        String residencyStatus,
        Long householdBookId,
        String phone,
        String occupation,
        OffsetDateTime createdAt) {
    public static ResidentResponse of(
            Resident r, Long apartment, String relation, String status, Long book) {
        return new ResidentResponse(
                r.id,
                apartment,
                r.fullName,
                r.cccd,
                r.dob,
                r.gender,
                relation,
                status,
                book,
                r.phone,
                r.occupation,
                VnTime.fromUtc(r.createdAt));
    }
}
