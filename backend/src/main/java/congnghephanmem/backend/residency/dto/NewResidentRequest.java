package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record NewResidentRequest(
        @NotBlank @Size(max = 100) String fullName,
        @NotBlank @Pattern(regexp = "[0-9]{12}") String cccd,
        @NotNull LocalDate dob,
        @NotBlank @Pattern(regexp = "MALE|FEMALE|OTHER") String gender,
        @Size(max = 20) String phone,
        @Size(max = 100) String occupation) {}
