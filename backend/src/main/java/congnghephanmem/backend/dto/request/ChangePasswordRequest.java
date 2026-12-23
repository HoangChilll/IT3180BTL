package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record ChangePasswordRequest(
        @NotEmpty @Size(max = 128) String oldPassword, @NotEmpty @Size(max = 128) String newPassword) {
    /** Không để mật khẩu lọt vào log. */
    @Override
    public String toString() {
        return "ChangePasswordRequest[]";
    }
}
