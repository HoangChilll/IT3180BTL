package congnghephanmem.backend.dto.response;

import java.time.OffsetDateTime;

public record UserResponse(
        Long id,
        String username,
        String fullName,
        String roleCode,
        String status,
        String email,
        String phone,
        String lockedReason,
        OffsetDateTime createdAt,
        OffsetDateTime lastLoginAt) {}
