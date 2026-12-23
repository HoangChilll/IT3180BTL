package congnghephanmem.backend.staff;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import congnghephanmem.backend.support.ApiIntegrationSupport;
import org.junit.jupiter.api.Test;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.jdbc.Sql;

@WithMockUser(roles = "ADMIN")
class AdminUserApiTests extends ApiIntegrationSupport {
    @Test
    void listsRolesInNameOrder() throws Exception {
        db.update("INSERT INTO roles(code, name) VALUES ('STAFF', 'Nhân viên'), ('ADMIN', 'Ban quản trị')");

        mvc.perform(get("/api/v1/admin/roles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].code").value("ADMIN"))
                .andExpect(jsonPath("$[0].name").value("Ban quản trị"))
                .andExpect(jsonPath("$[1].code").value("STAFF"))
                .andExpect(jsonPath("$[1].name").value("Nhân viên"));
    }

    @Test
    @Sql("/staff-fixture.sql")
    void filtersStaffByNameRoleAndStatus() throws Exception {
        mvc.perform(get("/api/v1/admin/users?q=Lan&roleCode=ADMIN&status=ACTIVE&page=0&size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].username").value("lan.ng"))
                .andExpect(jsonPath("$.items[0].roleCode").value("ADMIN"))
                .andExpect(jsonPath("$.items[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.size").value(1));
    }

    @Test
    @Sql("/staff-fixture.sql")
    void readsStaffContactDetails() throws Exception {
        mvc.perform(get("/api/v1/admin/users/4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(4))
                .andExpect(jsonPath("$.fullName").value("Lan Nguyen"))
                .andExpect(jsonPath("$.email").value("lan@example.test"))
                .andExpect(jsonPath("$.phone").value("0900000004"))
                .andExpect(jsonPath("$.lockedReason").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.lastLoginAt").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    @Sql("/staff-fixture.sql")
    void requiresLettersAndDigitsAndCreatesActiveStaff() throws Exception {
        mvc.perform(post("/api/v1/admin/users")
                        .contentType("application/json")
                        .content("""
                            {
                              "username": "new.staff",
                              "initialPassword": "abcdefgh",
                              "fullName": "New Staff",
                              "roleCode": "ADMIN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/admin/users")
                        .contentType("application/json")
                        .content("""
                            {
                              "username": "new.staff",
                              "initialPassword": "12345678",
                              "fullName": "New Staff",
                              "roleCode": "ADMIN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/admin/users")
                        .contentType("application/json")
                        .content("""
                            {
                              "username": "new.staff",
                              "initialPassword": "a1",
                              "fullName": "New Staff",
                              "roleCode": "ADMIN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/admin/users")
                        .contentType("application/json")
                        .content("""
                            {
                              "username": "new.staff",
                              "initialPassword": "initial123",
                              "fullName": "New Staff",
                              "roleCode": "ADMIN"
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.username").value("new.staff"))
                .andExpect(jsonPath("$.roleCode").value("ADMIN"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.lockedReason").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    @Sql("/staff-fixture.sql")
    void clearsExplicitNullAndPreservesOmittedStaffContact() throws Exception {
        mvc.perform(patch("/api/v1/admin/users/4")
                        .contentType("application/json")
                        .content("""
                            {
                              "fullName": "Lan Tran",
                              "email": null
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Lan Tran"))
                .andExpect(jsonPath("$.email").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.phone").value("0900000004"))
                .andExpect(jsonPath("$.roleCode").value("ADMIN"));
    }

    @Test
    @Sql("/staff-fixture.sql")
    void locksStaffWithReasonAndClearsReasonOnActivation() throws Exception {
        mvc.perform(patch("/api/v1/admin/users/4/status")
                        .contentType("application/json")
                        .content("""
                            {
                              "status": "LOCKED"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(patch("/api/v1/admin/users/4/status")
                        .contentType("application/json")
                        .content("""
                            {
                              "status": "LOCKED",
                              "reason": "On leave"
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("LOCKED"))
                .andExpect(jsonPath("$.lockedReason").value("On leave"));

        mvc.perform(patch("/api/v1/admin/users/4/status")
                        .contentType("application/json")
                        .content("""
                            {
                              "status": "ACTIVE"
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.lockedReason").value(org.hamcrest.Matchers.nullValue()));
    }
}
