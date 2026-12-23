package congnghephanmem.backend.dto.response;

import java.time.OffsetDateTime;

/** SessionDTO trong docs/09-sequence-dang-nhap.svg: thông tin phiên, không chứa mã băm mật khẩu. */
public record SessionResponse(
        Long userId, String username, String fullName, String roleCode, OffsetDateTime lastLoginAt) {}
