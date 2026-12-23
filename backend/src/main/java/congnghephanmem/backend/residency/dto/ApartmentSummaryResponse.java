package congnghephanmem.backend.residency.dto;

import java.math.BigDecimal;

public record ApartmentSummaryResponse(
        Long id,
        String code,
        Short floor,
        BigDecimal area,
        String apartmentType,
        String status,
        String representativeName,
        long residentCount) {}
