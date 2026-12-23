package congnghephanmem.backend.staff;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.security.PasswordPolicy;
import congnghephanmem.backend.staff.dto.AuthDtos.ChangePasswordRequest;
import congnghephanmem.backend.staff.dto.AuthDtos.LoginRequest;
import congnghephanmem.backend.staff.dto.AuthDtos.SessionResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Đăng nhập, đổi mật khẩu theo docs/so-do/09-sequence-dang-nhap.svg.
 *
 * <p>{@code noRollbackFor = ApiException.class}: số lần nhập sai phải được COMMIT dù request trả lỗi.
 */
@Service
@Transactional(noRollbackFor = ApiException.class)
public class AuthService {
    static final int MAX_FAILED_ATTEMPTS = 5;
    static final Duration TEMP_LOCK = Duration.ofMinutes(15);
    /** Giá trị {@code password_hash} của tài khoản trong docs/seed.sql chưa từng đặt mật khẩu. */
    static final String DEMO_HASH = "!DISABLED_DEMO_ACCOUNT!";

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final String demoPassword;
    private final String unknownUserHash;

    public AuthService(UserRepository users, PasswordEncoder passwords,
            @Value("${auth.demo-password:}") String demoPassword) {
        this.users = users;
        this.passwords = passwords;
        this.demoPassword = demoPassword;
        this.unknownUserHash = passwords.encode("unknown-user");
    }

    public User authenticate(LoginRequest input) {
        User user = users.lockByUsername(input.username().trim()).orElse(null);
        if (user == null) {
            // Vẫn băm một lần để thời gian phản hồi không cho biết tên đăng nhập có tồn tại hay không.
            passwords.matches(input.password(), unknownUserHash);
            throw invalidCredentials();
        }
        if ("LOCKED".equals(user.status)) {
            throw new ApiException(HttpStatus.LOCKED, "ACCOUNT_LOCKED",
                    "Tài khoản đang bị khóa. Liên hệ Trưởng Ban quản trị để mở khóa.");
        }
        LocalDateTime now = VnTime.nowUtc();
        if (user.lockedUntil != null) {
            if (user.lockedUntil.isAfter(now)) {
                throw temporarilyLocked(Duration.between(now, user.lockedUntil));
            }
            user.failedAttempts = 0;
            user.lockedUntil = null;
        }
        if (!matches(input.password(), user)) {
            user.failedAttempts = (short) Math.min(MAX_FAILED_ATTEMPTS, user.failedAttempts + 1);
            if (user.failedAttempts >= MAX_FAILED_ATTEMPTS) {
                user.lockedUntil = now.plus(TEMP_LOCK);
                throw temporarilyLocked(TEMP_LOCK);
            }
            throw invalidCredentials();
        }
        user.failedAttempts = 0;
        user.lastLoginAt = now;
        return user;
    }

    @Transactional(readOnly = true)
    public SessionResponse session(long userId) {
        return view(find(userId));
    }

    public User changePassword(long userId, ChangePasswordRequest input) {
        User user = users.lockById(userId).orElseThrow(AuthService::accountMissing);
        if (!matches(input.oldPassword(), user)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WRONG_OLD_PASSWORD", "Mật khẩu hiện tại không chính xác.");
        }
        if (!PasswordPolicy.accepts(input.newPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WEAK_PASSWORD",
                    "Mật khẩu mới phải có ít nhất 8 ký tự và bao gồm cả chữ cái lẫn chữ số.");
        }
        if (input.newPassword().equals(input.oldPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SAME_PASSWORD", "Mật khẩu mới phải khác mật khẩu hiện tại.");
        }
        user.passwordHash = passwords.encode(input.newPassword());
        return user;
    }

    public static SessionResponse view(User user) {
        return new SessionResponse(
                user.id, user.username, user.fullName, user.roleCode, VnTime.fromUtc(user.lastLoginAt));
    }

    private boolean matches(String password, User user) {
        if (DEMO_HASH.equals(user.passwordHash)) {
            return !demoPassword.isBlank() && demoPassword.equals(password);
        }
        return passwords.matches(password, user.passwordHash);
    }

    private User find(long userId) {
        return users.findById(userId).orElseThrow(AuthService::accountMissing);
    }

    private static ApiException accountMissing() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Tài khoản không còn tồn tại");
    }

    private static ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Sai tên đăng nhập hoặc mật khẩu.");
    }

    private static ApiException temporarilyLocked(Duration remaining) {
        long minutes = Math.max(1, (remaining.toSeconds() + 59) / 60);
        return new ApiException(HttpStatus.LOCKED, "ACCOUNT_TEMP_LOCKED",
                "Tài khoản bị tạm khóa do nhập sai mật khẩu " + MAX_FAILED_ATTEMPTS + " lần. Thử lại sau " + minutes
                        + " phút.");
    }
}
