package congnghephanmem.backend.repository;

import congnghephanmem.backend.dto.response.ResidentSummaryResponse;
import congnghephanmem.backend.entity.Resident;

public record ResidentSnapshot(
        Resident resident,
        Long apartmentId,
        String apartmentCode,
        Long bookId,
        String relationship,
        String status) {
    public ResidentSummaryResponse row() {
        return new ResidentSummaryResponse(
                resident.id,
                apartmentId,
                resident.fullName,
                resident.cccd,
                resident.dob,
                resident.gender,
                relationship,
                status);
    }
}
