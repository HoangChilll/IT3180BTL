package congnghephanmem.backend.residency.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record ApartmentResponse(
        Long id,
        String code,
        Short floor,
        BigDecimal area,
        String apartmentType,
        String status,
        String representativeName,
        long residentCount,
        String notes,
        OffsetDateTime createdAt) {}
