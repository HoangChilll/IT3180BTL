package congnghephanmem.backend.residency.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record OpenHouseholdBookRequest(
        @NotBlank @Size(max = 40) String bookNo,
        @NotNull LocalDate issuedOn,
        @NotNull @Valid RepresentativeRequest representative) {}
