package congnghephanmem.backend.staff.dto;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.Optional;

/** Tài khoản cán bộ và vai trò (A01–A06), đặt lại mật khẩu. */
public final class UserDtos {
    private UserDtos() {}

    public record RoleResponse(String code, String name) {}

    public record UserSearchRequest(
            String q,
            String roleCode,
            @Pattern(regexp = "ACTIVE|LOCKED") String status,
            @Min(0) Integer page,
            @Min(1) Integer size) {}

    public record UserSummaryResponse(
            Long id, String username, String fullName, String roleCode, String status) {}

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

    public record CreateUserRequest(
            @NotBlank @Size(max = 50) String username,
            @NotBlank String initialPassword,
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Size(max = 32) String roleCode,
            @Size(max = 254) String email,
            @Size(max = 20) String phone) {}

    public static class UpdateUserRequest {
        @JsonSetter(nulls = Nulls.FAIL)
        @Size(max = 100)
        @Pattern(regexp = "(?s).*\\S.*")
        public String fullName;

        @JsonSetter(nulls = Nulls.FAIL)
        @Size(max = 32)
        @Pattern(regexp = "(?s).*\\S.*")
        public String roleCode;

        public Optional<@Size(max = 254) String> email;
        public Optional<@Size(max = 20) String> phone;
    }

    public record UpdateUserStatusRequest(
            @NotBlank @Pattern(regexp = "ACTIVE|LOCKED") String status,
            @Size(max = 255) String reason) {}

    public record ResetPasswordRequest(@NotEmpty @Size(max = 128) String newPassword) {
        /** Không để mật khẩu lọt vào log. */
        @Override
        public String toString() {
            return "ResetPasswordRequest[]";
        }
    }
}
