package congnghephanmem.backend.service;

import congnghephanmem.backend.dto.ApiPage;
import congnghephanmem.backend.dto.request.*;
import congnghephanmem.backend.dto.response.*;
import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.exception.InvalidRequestException;
import congnghephanmem.backend.exception.ResourceNotFoundException;
import congnghephanmem.backend.repository.*;
import congnghephanmem.backend.util.VnTime;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Service
@Transactional
public class AdminUserService {
    private final UserRepository users;
    private final PasswordEncoder passwords;

    public AdminUserService(UserRepository users) {
        this.users = users;
        this.passwords =
                org.springframework.security.crypto.password.Pbkdf2PasswordEncoder
                        .defaultsForSpringSecurity_v5_8();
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
    public ApiPage<UserSummaryResponse> users(UserSearchRequest query) {
        var filter =
                Filters.<User>contains(query.q(), "username", "fullName")
                        .and(Filters.equal("roleCode", query.roleCode()))
                        .and(Filters.equal("status", query.status()));
        return ApiPage.of(
                users.findAll(filter, ApiPage.request(query.page(), query.size(), "id"))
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

    public UserResponse detail(long id) {
        return view(findUser(id));
    }

    public UserResponse create(CreateUserRequest input) {
        String password = input.initialPassword();
        if (password.length() < 8
                || password.codePoints().noneMatch(Character::isLetter)
                || password.codePoints().noneMatch(Character::isDigit))
            throw new InvalidRequestException("initialPassword");
        User u = new User();
        u.username = input.username();
        u.passwordHash = "{pbkdf2@SpringSecurity_v5_8}" + passwords.encode(password);
        u.fullName = input.fullName();
        u.roleCode = input.roleCode();
        u.status = "ACTIVE";
        u.failedAttempts = 0;
        u.createdAt = VnTime.nowUtc();
        u.email = input.email();
        u.phone = input.phone();
        return view(users.saveAndFlush(u));
    }

    public UserResponse edit(long id, UpdateUserRequest input) {
        User u = findUser(id);
        if (input.fullName != null) u.fullName = input.fullName;
        if (input.roleCode != null) u.roleCode = input.roleCode;
        if (input.email != null) u.email = input.email.orElse(null);
        if (input.phone != null) u.phone = input.phone.orElse(null);
        return view(u);
    }

    public UserResponse status(long id, UpdateUserStatusRequest input) {
        User u = findUser(id);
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
}
