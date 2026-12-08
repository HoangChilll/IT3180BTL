package congnghephanmem.backend.service;

import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.repository.*;
import congnghephanmem.backend.dto.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.Map;

@Service
@Transactional
public class AdminUserService {
    private final UserRepository users;
    private final PasswordEncoder passwords;

    public AdminUserService(UserRepository users) {
        this.users = users;
        this.passwords = org.springframework.security.crypto.factory.PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    public record Summary(Long id,String username,String fullName,String roleCode,String status) {}
    public record Detail(Long id,String username,String fullName,String roleCode,String status,String email,
                         String phone,String lockedReason,LocalDateTime createdAt,LocalDateTime lastLoginAt) {}

    private Detail view(User u) {
        return new Detail(u.id,u.username,u.fullName,u.roleCode,u.status,u.email,u.phone,u.lockedReason,u.createdAt,u.lastLoginAt);
    }

    @Transactional(readOnly=true)
    public ApiPage<Summary> users(Map<String,String> query) {
        var filter = Filters.<User>contains(query.get("q"),"username","fullName")
                .and(Filters.equal("roleCode",query.get("roleCode"))).and(Filters.equal("status",query.get("status")));
        return ApiPage.of(users.findAll(filter,ApiPage.request(query,"id"))
                .map(u -> new Summary(u.id,u.username,u.fullName,u.roleCode,u.status)));
    }

    public Detail detail(long id) { return view(users.findById(id).orElseThrow()); }

    public Detail create(Input input) {
        String password = input.text("initialPassword");
        if (password.length()<8 || password.codePoints().noneMatch(Character::isLetter)
                || password.codePoints().noneMatch(Character::isDigit)) throw Input.bad("initialPassword");
        User u = new User();
        u.username = input.text("username");
        u.passwordHash = passwords.encode(password);
        u.fullName = input.text("fullName");
        u.roleCode = input.text("roleCode");
        u.status = "ACTIVE";
        u.failedAttempts = 0;
        u.createdAt = LocalDateTime.now();
        u.email = input.optional("email");
        u.phone = input.optional("phone");
        return view(users.saveAndFlush(u));
    }

    public Detail edit(long id, Input input) {
        User u = users.findById(id).orElseThrow();
        if (input.containsKey("fullName")) u.fullName = input.text("fullName");
        if (input.containsKey("roleCode")) u.roleCode = input.text("roleCode");
        if (input.containsKey("email")) u.email = input.optional("email");
        if (input.containsKey("phone")) u.phone = input.optional("phone");
        return view(u);
    }

    public Detail status(long id, Input input) {
        User u = users.findById(id).orElseThrow();
        u.status = input.choice("status","ACTIVE","LOCKED");
        u.lockedReason = u.status.equals("LOCKED") ? input.text("reason") : null;
        return view(u);
    }
}
