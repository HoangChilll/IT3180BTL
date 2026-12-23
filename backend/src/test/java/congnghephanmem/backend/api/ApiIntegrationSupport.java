package congnghephanmem.backend.api;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;

import congnghephanmem.backend.entity.User;
import congnghephanmem.backend.security.StaffPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
abstract class ApiIntegrationSupport {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;

    /** Gọi API với phiên của một cán bộ có trong bảng {@code users}. */
    RequestPostProcessor signedIn(long userId) {
        return request -> {
            User user = db.queryForObject(
                    "SELECT username, password_hash, role_code FROM users WHERE id = ?",
                    (row, n) -> {
                        User u = new User();
                        u.id = userId;
                        u.username = row.getString("username");
                        u.passwordHash = row.getString("password_hash");
                        u.roleCode = row.getString("role_code");
                        return u;
                    },
                    userId);
            return authentication(StaffPrincipal.authentication(user)).postProcessRequest(request);
        };
    }
}
