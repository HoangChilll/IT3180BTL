package congnghephanmem.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import congnghephanmem.backend.support.ApiIntegrationSupport;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** Ma trận quyền: mỗi API chỉ mở cho đúng các vai trò được liệt kê. */
class ApiPermissionTests extends ApiIntegrationSupport {
    private static final List<String> ROLES = List.of("ADMIN", "ACCOUNTANT", "CASHIER", "RESIDENT_OFFICER");
    private static final Set<String> PUBLIC = Set.of(
            "GET /api/v1/health", "POST /api/v1/auth/login", "POST /api/v1/auth/logout");

    @Autowired @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mappings;

    @ParameterizedTest(name = "{0} {1}")
    @CsvSource(delimiter = '|', textBlock = """
            GET   | /admin/roles                              | ADMIN
            GET   | /admin/users                              | ADMIN
            GET   | /admin/users/1                            | ADMIN
            POST  | /admin/users                              | ADMIN
            PATCH | /admin/users/1                            | ADMIN
            PATCH | /admin/users/1/status                     | ADMIN
            POST  | /admin/users/1/password-reset             | ADMIN
            GET   | /apartments                               | ADMIN ACCOUNTANT CASHIER RESIDENT_OFFICER
            GET   | /apartments/1                             | ADMIN ACCOUNTANT CASHIER RESIDENT_OFFICER
            POST  | /apartments                               | ADMIN RESIDENT_OFFICER
            PATCH | /apartments/1                             | ADMIN RESIDENT_OFFICER
            GET   | /apartments/1/household-books             | ADMIN RESIDENT_OFFICER
            POST  | /apartments/1/household-books             | ADMIN RESIDENT_OFFICER
            GET   | /apartments/1/representatives             | ADMIN RESIDENT_OFFICER
            GET   | /household-books/1                        | ADMIN RESIDENT_OFFICER
            PATCH | /household-books/1                        | ADMIN RESIDENT_OFFICER
            POST  | /household-books/1/members                | ADMIN RESIDENT_OFFICER
            POST  | /household-books/1/splits                 | ADMIN RESIDENT_OFFICER
            POST  | /household-books/1/representative-changes | ADMIN RESIDENT_OFFICER
            GET   | /residents                                | ADMIN RESIDENT_OFFICER
            GET   | /residents/1                              | ADMIN RESIDENT_OFFICER
            PATCH | /residents/1                              | ADMIN RESIDENT_OFFICER
            POST  | /residents/1/residency-events             | ADMIN RESIDENT_OFFICER
            GET   | /residency-events                         | ADMIN RESIDENT_OFFICER
            PATCH | /residency-events/1                       | ADMIN RESIDENT_OFFICER
            GET   | /residency-events/1/declaration           | ADMIN RESIDENT_OFFICER
            GET   | /residency-reports/roster                 | ADMIN RESIDENT_OFFICER
            GET   | /fee-rates                                | ADMIN ACCOUNTANT
            POST  | /fee-rates                                | ADMIN ACCOUNTANT
            GET   | /donation-campaigns                       | ADMIN ACCOUNTANT CASHIER
            GET   | /donation-campaigns/1                     | ADMIN ACCOUNTANT CASHIER
            POST  | /donation-campaigns                       | ADMIN ACCOUNTANT
            PATCH | /donation-campaigns/1                     | ADMIN ACCOUNTANT
            POST  | /fee-invoices/generate                    | ADMIN ACCOUNTANT
            GET   | /fee-invoices                             | ADMIN ACCOUNTANT
            GET   | /fee-invoices/1                           | ADMIN ACCOUNTANT
            GET   | /fee-statements                           | ADMIN ACCOUNTANT
            GET   | /vehicles                                 | ADMIN ACCOUNTANT RESIDENT_OFFICER
            POST  | /vehicles                                 | ADMIN ACCOUNTANT RESIDENT_OFFICER
            GET   | /vehicles/1                               | ADMIN ACCOUNTANT RESIDENT_OFFICER
            PATCH | /vehicles/1                               | ADMIN ACCOUNTANT RESIDENT_OFFICER
            GET   | /utility-bills                            | ADMIN ACCOUNTANT
            POST  | /utility-bills                            | ADMIN ACCOUNTANT
            GET   | /utility-bills/1                          | ADMIN ACCOUNTANT
            PATCH | /utility-bills/1                          | ADMIN ACCOUNTANT
            GET   | /debts                                    | ADMIN ACCOUNTANT CASHIER
            GET   | /receipts                                 | ADMIN ACCOUNTANT CASHIER
            POST  | /receipts                                 | ADMIN ACCOUNTANT CASHIER
            GET   | /receipts/1                               | ADMIN ACCOUNTANT CASHIER
            GET   | /receipts/1/pdf                           | ADMIN ACCOUNTANT CASHIER
            GET   | /reports/collections                      | ADMIN ACCOUNTANT
            GET   | /reports/apartment-balances               | ADMIN ACCOUNTANT
            GET   | /reports/donations                        | ADMIN ACCOUNTANT
            """)
    void onlyListedRolesReachTheApi(String method, String path, String allowed) throws Exception {
        for (String role : ROLES) {
            int status = mvc.perform(request(HttpMethod.valueOf(method), "/api/v1" + path)
                            .with(user("staff").roles(role))
                            .contentType("application/json"))
                    .andReturn().getResponse().getStatus();
            if (List.of(allowed.split(" ")).contains(role)) {
                assertThat(status).as(role).isNotIn(401, 403);
            } else {
                assertThat(status).as(role).isEqualTo(403);
            }
        }
    }

    /** Quét mọi API đang có, nên API thêm sau này cũng được kiểm tra. */
    @Test
    void everyApiExceptPublicOnesRequiresSignIn() throws Exception {
        Set<String> open = new TreeSet<>();
        int checked = 0;
        for (var mapping : mappings.getHandlerMethods().keySet()) {
            for (String pattern : mapping.getPatternValues()) {
                if (!pattern.startsWith("/api/")) continue;
                for (var method : mapping.getMethodsCondition().getMethods()) {
                    int status = mvc.perform(request(method.asHttpMethod(), pattern.replaceAll("\\{\\w+}", "1"))
                            .contentType("application/json")).andReturn().getResponse().getStatus();
                    checked++;
                    if (status != 401) open.add(method + " " + pattern);
                }
            }
        }
        assertThat(checked).isGreaterThanOrEqualTo(52);
        assertThat(open).isEqualTo(new TreeSet<>(PUBLIC));
    }

    @Test
    void deniedRequestsReturnJsonErrors() throws Exception {
        mvc.perform(get("/api/v1/residents"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(get("/api/v1/residents").with(user("staff").roles("CASHIER")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.message").isNotEmpty());
        mvc.perform(get("/api/v1/not-declared").with(user("staff").roles("ADMIN")))
                .andExpect(status().isForbidden());
    }

    @Test
    void userIdHeaderIsNotAnIdentity() throws Exception {
        mvc.perform(get("/api/v1/receipts").header("X-User-Id", "1")).andExpect(status().isUnauthorized());
    }
}
