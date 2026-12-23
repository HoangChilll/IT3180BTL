package congnghephanmem.backend.staff.dto;

import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;

/** Đăng nhập, phiên làm việc và tự đổi mật khẩu. */
public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank @Size(max = 50) String username, @NotEmpty @Size(max = 128) String password) {
        /** Không để mật khẩu lọt vào log. */
        @Override
        public String toString() {
            return "LoginRequest[username=" + username + "]";
        }
    }

    /** SessionDTO trong docs/so-do/09-sequence-dang-nhap.svg: thông tin phiên, không chứa mã băm mật khẩu. */
    public record SessionResponse(
            Long userId, String username, String fullName, String roleCode, OffsetDateTime lastLoginAt) {}

    public record ChangePasswordRequest(
            @NotEmpty @Size(max = 128) String oldPassword, @NotEmpty @Size(max = 128) String newPassword) {
        /** Không để mật khẩu lọt vào log. */
        @Override
        public String toString() {
            return "ChangePasswordRequest[]";
        }
    }
}
