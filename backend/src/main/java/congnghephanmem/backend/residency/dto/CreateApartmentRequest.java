package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateApartmentRequest(
        @NotBlank @Size(max = 20) String code,
        @NotNull @Min(1) @Max(30) Short floor,
        @NotNull @DecimalMin("30") @DecimalMax("250") BigDecimal area,
        @NotBlank @Pattern(regexp = "1PN|2PN|3PN|Penthouse") String apartmentType,
        @Pattern(regexp = "VACANT|OCCUPIED") String status,
        @Size(max = 500) String notes) {}
