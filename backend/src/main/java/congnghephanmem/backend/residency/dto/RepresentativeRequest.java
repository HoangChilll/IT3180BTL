package congnghephanmem.backend.residency.dto;

import jakarta.validation.constraints.*;

public record RepresentativeRequest(
        @NotBlank @Size(max = 100) String residentName,
        @NotBlank @Pattern(regexp = "[0-9]{12}") String cccd,
        @NotBlank @Size(max = 20) String phone,
        @Size(max = 255) String note) {}
