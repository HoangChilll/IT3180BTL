package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;

public record ApartmentSearchRequest(
        String code,
        Short floor,
        @Pattern(regexp = "1PN|2PN|3PN|Penthouse") String apartmentType,
        @Pattern(regexp = "OCCUPIED|VACANT") String status,
        @Min(0) Integer page,
        @Min(1) Integer size) {}
