package congnghephanmem.backend.dto.request;

import jakarta.validation.constraints.*;

public record LoginRequest(
        @NotBlank @Size(max = 50) String username, @NotEmpty @Size(max = 128) String password) {
    /** Không để mật khẩu lọt vào log. */
    @Override
    public String toString() {
        return "LoginRequest[username=" + username + "]";
    }
}
