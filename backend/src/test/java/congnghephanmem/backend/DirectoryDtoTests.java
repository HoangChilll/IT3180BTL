package congnghephanmem.backend;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import congnghephanmem.backend.entity.Role;
import congnghephanmem.backend.repository.RoleRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DirectoryDtoTests {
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
                        post("/admin/users")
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
                        patch("/admin/users/{id}", id)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"email\":null}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").isEmpty())
                .andExpect(jsonPath("$.phone").value("0123456789"));
    }

    @Test
    void rejectsInvalidTypedFiltersAndNullRequiredPatchFields() throws Exception {
        mvc.perform(get("/residents").param("residencyStatus", "UNKNOWN"))
                .andExpect(status().isBadRequest());
        mvc.perform(
                        patch("/apartments/1")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"area\":null}"))
                .andExpect(status().isBadRequest());
    }
}
