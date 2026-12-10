package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record UpdateUserStatusRequest(
        @NotBlank @Pattern(regexp = "ACTIVE|LOCKED") String status,
        @Size(max = 255) String reason) {}
