package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record CreateUserRequest(
        @NotBlank @Size(max = 50) String username,
        @NotBlank String initialPassword,
        @NotBlank @Size(max = 100) String fullName,
        @NotBlank @Size(max = 32) String roleCode,
        @Size(max = 254) String email,
        @Size(max = 20) String phone) {}
