package congnghephanmem.backend.staff;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import congnghephanmem.backend.support.ApiIntegrationSupport;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.ResultActions;

/** UC001: đăng nhập, khóa tạm, đổi mật khẩu và hiệu lực của phiên. */
@Sql("/staff-fixture.sql")
class AuthApiTests extends ApiIntegrationSupport {
    private static final String PASSWORD = "BlueMoon2026";

    @Autowired PasswordEncoder passwords;
    @Autowired EntityManager em;

    @BeforeEach
    void setPasswords() {
        db.update("UPDATE users SET password_hash = ?", passwords.encode(PASSWORD));
    }

    private ResultActions login(String username, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .contentType("application/json")
                .content("{\"username\":\"%s\",\"password\":\"%s\"}".formatted(username, password)));
    }

    private MockHttpSession session(String username, String password) throws Exception {
        return (MockHttpSession) login(username, password)
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    /** Test chạy trong một transaction nên phải ghi xuống DB và bỏ cache JPA trước khi đọc, sửa bằng JDBC. */
    private void sync() {
        em.flush();
        em.clear();
    }

    @Test
    void signsInAndReturnsSessionWithoutCredentials() throws Exception {
        login("lan.cash", PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(6))
                .andExpect(jsonPath("$.roleCode").value("CASHIER"))
                .andExpect(jsonPath("$.lastLoginAt").isNotEmpty())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        mvc.perform(get("/api/v1/auth/me").session(session("lan.cash", PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("lan.cash"));
    }

    @Test
    void unknownUserAndWrongPasswordGetTheSameAnswer() throws Exception {
        for (String username : new String[] {"nobody", "lan.cash"}) {
            login(username, "wrong-pass1")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                    .andExpect(jsonPath("$.message").value("Sai tên đăng nhập hoặc mật khẩu."));
        }
    }

    @Test
    void fifthWrongPasswordLocksForFifteenMinutes() throws Exception {
        for (int i = 0; i < 4; i++) {
            login("lan.cash", "wrong-pass1").andExpect(status().isUnauthorized());
        }
        login("lan.cash", "wrong-pass1")
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("ACCOUNT_TEMP_LOCKED"));
        login("lan.cash", PASSWORD).andExpect(status().isLocked());

        sync();
        db.update("UPDATE users SET locked_until = UTC_TIMESTAMP() - INTERVAL 1 MINUTE WHERE id = 6");
        login("lan.cash", PASSWORD).andExpect(status().isOk());
        sync();
        assertThat(db.queryForObject("SELECT failed_attempts FROM users WHERE id = 6", Integer.class)).isZero();
    }

    @Test
    void lockedAccountCannotSignIn() throws Exception {
        login("lan.old", PASSWORD)
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    void demoAccountUsesConfiguredPasswordUntilItIsChanged() throws Exception {
        db.update("UPDATE users SET password_hash = '!DISABLED_DEMO_ACCOUNT!' WHERE id = 6");
        login("lan.cash", "!DISABLED_DEMO_ACCOUNT!").andExpect(status().isUnauthorized());
        var session = session("lan.cash", "DemoPass123");
        mvc.perform(post("/api/v1/auth/change-password").session(session)
                        .contentType("application/json")
                        .content("{\"oldPassword\":\"DemoPass123\",\"newPassword\":\"Changed2026\"}"))
                .andExpect(status().isNoContent());
        sync();
        login("lan.cash", "DemoPass123").andExpect(status().isUnauthorized());
        login("lan.cash", "Changed2026").andExpect(status().isOk());
    }

    @Test
    void changingPasswordEndsOtherSessions() throws Exception {
        var other = session("lan.cash", PASSWORD);
        var current = session("lan.cash", PASSWORD);

        mvc.perform(post("/api/v1/auth/change-password").session(current)
                        .contentType("application/json")
                        .content("{\"oldPassword\":\"wrong-pass1\",\"newPassword\":\"Changed2026\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("WRONG_OLD_PASSWORD"));
        mvc.perform(post("/api/v1/auth/change-password").session(current)
                        .contentType("application/json")
                        .content("{\"oldPassword\":\"BlueMoon2026\",\"newPassword\":\"abcdefgh\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("WEAK_PASSWORD"));
        var renewed = (MockHttpSession) mvc.perform(post("/api/v1/auth/change-password").session(current)
                        .contentType("application/json")
                        .content("{\"oldPassword\":\"BlueMoon2026\",\"newPassword\":\"Changed2026\"}"))
                .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);
        sync();

        mvc.perform(get("/api/v1/auth/me").session(renewed)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/auth/me").session(other)).andExpect(status().isUnauthorized());
    }

    @Test
    void lockAndRoleChangeApplyToOpenSessions() throws Exception {
        var cashier = session("lan.cash", PASSWORD);
        mvc.perform(get("/api/v1/admin/users").session(cashier)).andExpect(status().isForbidden());

        sync();
        db.update("UPDATE users SET role_code = 'ADMIN' WHERE id = 6");
        mvc.perform(get("/api/v1/admin/users").session(cashier)).andExpect(status().isOk());

        sync();
        db.update("UPDATE users SET status = 'LOCKED' WHERE id = 6");
        mvc.perform(get("/api/v1/auth/me").session(cashier)).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutEndsSession() throws Exception {
        var session = session("lan.cash", PASSWORD);
        mvc.perform(post("/api/v1/auth/logout").session(session)).andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    void adminCannotLockOrDemoteSelf() throws Exception {
        mvc.perform(patch("/api/v1/admin/users/4/status").with(signedIn(4))
                        .contentType("application/json").content("{\"status\":\"LOCKED\",\"reason\":\"x\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CANNOT_LOCK_SELF"));
        mvc.perform(patch("/api/v1/admin/users/4").with(signedIn(4))
                        .contentType("application/json").content("{\"roleCode\":\"CASHIER\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CANNOT_CHANGE_OWN_ROLE"));
    }

    private ResultActions reset(long id, String newPassword) throws Exception {
        return mvc.perform(post("/api/v1/admin/users/" + id + "/password-reset").with(signedIn(4))
                .contentType("application/json").content("{\"newPassword\":\"%s\"}".formatted(newPassword)));
    }

    @Test
    void adminResetReplacesPasswordClearsTemporaryLockAndEndsSessions() throws Exception {
        var open = session("lan.cash", PASSWORD);
        for (int i = 0; i < 5; i++) {
            login("lan.cash", "wrong-pass1");
        }
        login("lan.cash", PASSWORD).andExpect(status().isLocked());

        reset(6, "Reset2026").andExpect(status().isNoContent());
        sync();

        mvc.perform(get("/api/v1/auth/me").session(open)).andExpect(status().isUnauthorized());
        login("lan.cash", PASSWORD).andExpect(status().isUnauthorized());
        login("lan.cash", "Reset2026").andExpect(status().isOk());
    }

    @Test
    void adminResetKeepsAdministrativeLock() throws Exception {
        reset(7, "Reset2026").andExpect(status().isNoContent());
        sync();
        login("lan.old", "Reset2026").andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    void adminResetRejectsSelfWeakPasswordAndUnknownUser() throws Exception {
        reset(4, "Reset2026").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CANNOT_RESET_OWN_PASSWORD"));
        reset(6, "abcdefgh").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("WEAK_PASSWORD"));
        reset(999, "Reset2026").andExpect(status().isNotFound());
    }
}
