package congnghephanmem.backend.dto.request;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.Optional;

public class UpdateApartmentRequest {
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
