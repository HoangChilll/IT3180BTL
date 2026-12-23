package congnghephanmem.backend.config;

import congnghephanmem.backend.entity.Role;
import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.repository.RoleRepository;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.security.PasswordPolicy;
import congnghephanmem.backend.security.Roles;
import congnghephanmem.backend.common.VnTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tạo 4 vai trò và tài khoản quản trị đầu tiên khi triển khai không dùng dữ liệu mẫu. Chỉ chạy khi đã đặt
 * {@code ADMIN_USERNAME}, {@code ADMIN_PASSWORD} và bảng {@code users} còn trống.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwords;
    private final String username;
    private final String password;

    public AdminBootstrap(UserRepository users, RoleRepository roles, PasswordEncoder passwords,
            @Value("${auth.admin-username:}") String username, @Value("${auth.admin-password:}") String password) {
        this.users = users;
        this.roles = roles;
        this.passwords = passwords;
        this.username = username.trim();
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (username.isEmpty() || password.isEmpty() || users.count() > 0) {
            return;
        }
        if (!PasswordPolicy.accepts(password)) {
            throw new IllegalStateException("ADMIN_PASSWORD phải có ít nhất 8 ký tự, gồm cả chữ và số");
        }
        Map<String, String> names = new LinkedHashMap<>();
        names.put(Roles.ADMIN, "Trưởng Ban quản trị");
        names.put(Roles.ACCOUNTANT, "Kế toán");
        names.put(Roles.CASHIER, "Thủ quỹ");
        names.put(Roles.RESIDENT_OFFICER, "Cán bộ dân cư");
        names.forEach((code, name) -> {
            if (!roles.existsById(code)) {
                Role role = new Role();
                role.code = code;
                role.name = name;
                roles.save(role);
            }
        });
        roles.flush();

        User admin = new User();
        admin.username = username;
        admin.passwordHash = passwords.encode(password);
        admin.fullName = "Quản trị viên";
        admin.roleCode = Roles.ADMIN;
        admin.status = "ACTIVE";
        admin.failedAttempts = 0;
        admin.createdAt = VnTime.nowUtc();
        users.save(admin);
        log.info("Đã tạo tài khoản quản trị đầu tiên: {}", username);
    }
}
