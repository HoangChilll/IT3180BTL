package congnghephanmem.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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
        LocalDateTime createdAt) {}
