package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record ResetPasswordRequest(@NotEmpty @Size(max = 128) String newPassword) {
    /** Không để mật khẩu lọt vào log. */
    @Override
    public String toString() {
        return "ResetPasswordRequest[]";
    }
}
