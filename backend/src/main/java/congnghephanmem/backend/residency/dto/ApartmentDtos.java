package congnghephanmem.backend.residency.dto;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;

/** Căn hộ (A07–A10). */
public final class ApartmentDtos {
    private ApartmentDtos() {}

    public record ApartmentSearchRequest(
            String code,
            Short floor,
            @Pattern(regexp = "1PN|2PN|3PN|Penthouse") String apartmentType,
            @Pattern(regexp = "OCCUPIED|VACANT") String status,
            @Min(0) Integer page,
            @Min(1) Integer size) {}

    public record ApartmentSummaryResponse(
            Long id,
            String code,
            Short floor,
            BigDecimal area,
            String apartmentType,
            String status,
            String representativeName,
            long residentCount) {}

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

    public record CreateApartmentRequest(
            @NotBlank @Size(max = 20) String code,
            @NotNull @Min(1) @Max(30) Short floor,
            @NotNull @DecimalMin("30") @DecimalMax("250") BigDecimal area,
            @NotBlank @Pattern(regexp = "1PN|2PN|3PN|Penthouse") String apartmentType,
            @Pattern(regexp = "VACANT|OCCUPIED") String status,
            @Size(max = 500) String notes) {}

    public static class UpdateApartmentRequest {
        @JsonSetter(nulls = Nulls.FAIL)
        @Size(max = 20)
        @Pattern(regexp = "(?s).*\\S.*")
        public String code;

        @JsonSetter(nulls = Nulls.FAIL)
        @Min(1)
        @Max(30)
        public Short floor;

        @JsonSetter(nulls = Nulls.FAIL)
        @DecimalMin("30")
        @DecimalMax("250")
        public BigDecimal area;

        @JsonSetter(nulls = Nulls.FAIL)
        @Pattern(regexp = "1PN|2PN|3PN|Penthouse")
        public String apartmentType;

        @JsonSetter(nulls = Nulls.FAIL)
        @Pattern(regexp = "VACANT|OCCUPIED")
        public String status;

        public Optional<@Size(max = 500) String> notes;
    }
}
