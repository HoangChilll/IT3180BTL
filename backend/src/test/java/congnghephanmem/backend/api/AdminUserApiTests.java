package congnghephanmem.backend.api;

import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AdminUserApiTests extends ApiIntegrationSupport {
    @Test
    void listsRolesInNameOrder() throws Exception {
        db.update("INSERT INTO roles(code, name) VALUES ('STAFF', 'Nhân viên'), ('ADMIN', 'Ban quản trị')");

        mvc.perform(get("/admin/roles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].code").value("ADMIN"))
                .andExpect(jsonPath("$[0].name").value("Ban quản trị"))
                .andExpect(jsonPath("$[1].code").value("STAFF"))
                .andExpect(jsonPath("$[1].name").value("Nhân viên"));
    }
}
