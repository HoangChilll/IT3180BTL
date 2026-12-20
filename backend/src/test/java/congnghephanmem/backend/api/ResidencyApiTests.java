package congnghephanmem.backend.api;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql({"/staff-fixture.sql", "/residency-fixture.sql"})
class ResidencyApiTests extends ApiIntegrationSupport {

    @Test
    void filtersApartmentsWithCurrentOccupants() throws Exception {
        mvc.perform(get("/apartments?code=P501&floor=5&apartmentType=2PN&status=OCCUPIED&size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].code").value("P501"))
                .andExpect(jsonPath("$.items[0].residentCount").value(2))
                .andExpect(jsonPath("$.items[0].representativeName").value("An"));
    }

    @Test
    void readsApartmentDetails() throws Exception {
        mvc.perform(get("/apartments/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.code").value("P501"))
                .andExpect(jsonPath("$.floor").value(5))
                .andExpect(jsonPath("$.area").value(75.5))
                .andExpect(jsonPath("$.status").value("OCCUPIED"))
                .andExpect(jsonPath("$.apartmentType").value("2PN"))
                .andExpect(jsonPath("$.representativeName").value("An"))
                .andExpect(jsonPath("$.residentCount").value(2))
                .andExpect(jsonPath("$.notes").value("Corner"));
    }
}
