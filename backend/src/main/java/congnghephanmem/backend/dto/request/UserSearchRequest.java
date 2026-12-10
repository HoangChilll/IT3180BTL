package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record UserSearchRequest(
        String q,
        String roleCode,
        @Pattern(regexp = "ACTIVE|LOCKED") String status,
        @Min(0) Integer page,
        @Min(1) Integer size) {}
