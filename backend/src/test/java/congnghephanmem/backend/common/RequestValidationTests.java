package congnghephanmem.backend.common;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import congnghephanmem.backend.entity.Role;
import congnghephanmem.backend.repository.RoleRepository;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@org.springframework.test.context.ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional
@WithMockUser(roles = "ADMIN")
class RequestValidationTests {
    @Autowired MockMvc mvc;
    @Autowired RoleRepository roles;
    @Autowired congnghephanmem.backend.repository.UserRepository users;

    @Test
    void staffResponseHidesCredentialsAndPatchDistinguishesNullFromOmission() throws Exception {
        var role = new Role();
        role.code = "TEST_DTO";
        role.name = "DTO test";
        roles.save(role);
        String username = UUID.randomUUID().toString();
        mvc.perform(
                        post("/api/v1/admin/users")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(
                                        """
{"username":"%s","initialPassword":"Password123","fullName":"First","roleCode":"TEST_DTO",
 "email":"first@example.org","phone":"0123456789"}
"""
                                                .formatted(username)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.initialPassword").doesNotExist());
        long id = users.findByUsername(username).orElseThrow().id;
        mvc.perform(
                        patch("/api/v1/admin/users/{id}", id)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"email\":null}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").isEmpty())
                .andExpect(jsonPath("$.phone").value("0123456789"));
    }

    @Test
    void rejectsInvalidTypedFiltersAndNullRequiredPatchFields() throws Exception {
        mvc.perform(get("/api/v1/residents").param("residencyStatus", "UNKNOWN"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
                .andExpect(jsonPath("$.statusCode").value(400))
                .andExpect(jsonPath("$.message").value("Dữ liệu không hợp lệ: tình trạng cư trú"));
        mvc.perform(
                        patch("/api/v1/apartments/1")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"area\":null}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
                .andExpect(jsonPath("$.statusCode").value(400))
                .andExpect(jsonPath("$.message").value("Nội dung gửi lên không hợp lệ"));
    }

    @Test
    void missingUserAndInvalidReportFormatReturnJsonErrors() throws Exception {
        mvc.perform(get("/api/v1/admin/users/-1"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.statusCode").value(404))
                .andExpect(jsonPath("$.message").value("Không tìm thấy tài khoản cán bộ -1"));
        mvc.perform(get("/api/v1/residency-events/1/declaration")
                        .param("format", "docx").accept(MediaType.APPLICATION_PDF))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
                .andExpect(jsonPath("$.statusCode").value(400))
                .andExpect(jsonPath("$.message").value("Dữ liệu không hợp lệ: định dạng file"));
    }

    @Test
    void duplicateApartmentReturnsConflict() throws Exception {
        String code = UUID.randomUUID().toString().substring(0, 20);
        String body = """
                {"code":"%s","floor":1,"area":70,"apartmentType":"2PN"}
                """.formatted(code);
        mvc.perform(post("/api/v1/apartments").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/v1/apartments").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_RECORD"))
                .andExpect(jsonPath("$.statusCode").value(409))
                .andExpect(jsonPath("$.message").value("Dữ liệu đã tồn tại"));
    }
}
