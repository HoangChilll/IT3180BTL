package congnghephanmem.backend.staff;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.error.InvalidRequestException;
import congnghephanmem.backend.common.error.ResourceNotFoundException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.repository.Filters;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.security.CurrentStaff;
import congnghephanmem.backend.security.PasswordPolicy;
import congnghephanmem.backend.staff.dto.UserDtos.CreateUserRequest;
import congnghephanmem.backend.staff.dto.UserDtos.ResetPasswordRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UpdateUserRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UpdateUserStatusRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UserResponse;
import congnghephanmem.backend.staff.dto.UserDtos.UserSearchRequest;
import congnghephanmem.backend.staff.dto.UserDtos.UserSummaryResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AdminUserService {
    private final UserRepository users;
    private final PasswordEncoder passwords;

    private final CurrentStaff currentStaff;

    public AdminUserService(UserRepository users, PasswordEncoder passwords, CurrentStaff currentStaff) {
        this.users = users;
        this.passwords = passwords;
        this.currentStaff = currentStaff;
    }

    /** Quản trị viên không tự khóa hay tự hạ quyền, nên hệ thống luôn còn ít nhất một người quản trị. */
    private boolean isSelf(long id) {
        return currentStaff.findId().filter(current -> current == id).isPresent();
    }

    private UserResponse view(User u) {
        return new UserResponse(
                u.id,
                u.username,
                u.fullName,
                u.roleCode,
                u.status,
                u.email,
                u.phone,
                u.lockedReason,
                VnTime.fromUtc(u.createdAt),
                VnTime.fromUtc(u.lastLoginAt));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserSummaryResponse> listUsers(UserSearchRequest query) {
        var filter =
                Filters.<User>contains(query.q(), "username", "fullName")
                        .and(Filters.equal("roleCode", query.roleCode()))
                        .and(Filters.equal("status", query.status()));
        return PageResponse.from(
                users.findAll(filter, Paging.sortedBy("id", query.page(), query.size()))
                        .map(
                                u ->
                                        new UserSummaryResponse(
                                                u.id,
                                                u.username,
                                                u.fullName,
                                                u.roleCode,
                                                u.status)));
    }

    private User findUser(long id) {
        return users.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    private User lockUser(long id) {
        return users.lockById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    public UserResponse getUser(long id) {
        return view(findUser(id));
    }

    public UserResponse createUser(CreateUserRequest input) {
        String password = input.initialPassword();
        if (!PasswordPolicy.accepts(password))
            throw new InvalidRequestException("initialPassword");
        User u = new User();
        u.username = input.username().trim();
        u.passwordHash = passwords.encode(password);
        u.fullName = input.fullName();
        u.roleCode = input.roleCode();
        u.status = "ACTIVE";
        u.failedAttempts = 0;
        u.createdAt = VnTime.nowUtc();
        u.email = input.email();
        u.phone = input.phone();
        return view(users.saveAndFlush(u));
    }

    public UserResponse updateUser(long id, UpdateUserRequest input) {
        User u = lockUser(id);
        if (input.roleCode != null && !input.roleCode.equals(u.roleCode) && isSelf(id))
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_CHANGE_OWN_ROLE",
                    "Bạn không thể tự đổi vai trò của chính mình");
        if (input.fullName != null) u.fullName = input.fullName;
        if (input.roleCode != null) u.roleCode = input.roleCode;
        if (input.email != null) u.email = input.email.orElse(null);
        if (input.phone != null) u.phone = input.phone.orElse(null);
        return view(u);
    }

    public UserResponse updateStatus(long id, UpdateUserStatusRequest input) {
        User u = lockUser(id);
        if ("LOCKED".equals(input.status()) && isSelf(id))
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_LOCK_SELF",
                    "Bạn không thể tự khóa tài khoản của chính mình");
        u.status = input.status();
        if ("LOCKED".equals(u.status) && (input.reason() == null || input.reason().isBlank()))
            throw new InvalidRequestException("reason");
        u.lockedReason = u.status.equals("LOCKED") ? input.reason() : null;
        if ("ACTIVE".equals(u.status)) {
            // Mở khóa cũng xóa bộ đếm đăng nhập sai và hạn khóa tạm thời.
            u.failedAttempts = 0;
            u.lockedUntil = null;
        }
        return view(u);
    }

    /**
     * Đặt lại mật khẩu cho cán bộ quên mật khẩu và gỡ khóa tạm do nhập sai. Mọi phiên đang mở của tài khoản kết thúc.
     * Khóa hành chính ({@code status = LOCKED}) giữ nguyên. Tự đổi mật khẩu phải qua AuthController để kiểm tra mật
     * khẩu hiện tại.
     */
    public void resetPassword(long id, ResetPasswordRequest input) {
        if (isSelf(id))
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_RESET_OWN_PASSWORD",
                    "Dùng chức năng Đổi mật khẩu để đổi mật khẩu của chính mình");
        if (!PasswordPolicy.accepts(input.newPassword()))
            throw new ApiException(HttpStatus.BAD_REQUEST, "WEAK_PASSWORD",
                    "Mật khẩu mới phải có ít nhất 8 ký tự và bao gồm cả chữ cái lẫn chữ số.");
        User u = lockUser(id);
        u.passwordHash = passwords.encode(input.newPassword());
        u.failedAttempts = 0;
        u.lockedUntil = null;
    }
}
