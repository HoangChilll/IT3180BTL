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

    @Test
    void validatesApartmentBoundsAndDefaultsToVacant() throws Exception {
        mvc.perform(post("/apartments")
                        .contentType("application/json")
                        .content("""
                            {
                              "code": "P777",
                              "floor": 0,
                              "area": 70,
                              "apartmentType": "2PN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/apartments")
                        .contentType("application/json")
                        .content("""
                            {
                              "code": "P777",
                              "floor": 31,
                              "area": 70,
                              "apartmentType": "2PN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/apartments")
                        .contentType("application/json")
                        .content("""
                            {
                              "code": "P777",
                              "floor": 7,
                              "area": 29,
                              "apartmentType": "2PN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/apartments")
                        .contentType("application/json")
                        .content("""
                            {
                              "code": "P777",
                              "floor": 7,
                              "area": 251,
                              "apartmentType": "2PN"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/apartments")
                        .contentType("application/json")
                        .content("""
                            {
                              "code": "P777",
                              "floor": 7,
                              "area": 70,
                              "apartmentType": "2PN"
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.status").value("VACANT"))
                .andExpect(jsonPath("$.residentCount").value(0))
                .andExpect(jsonPath("$.representativeName").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void changesAreaAndClearsApartmentNotes() throws Exception {
        mvc.perform(patch("/apartments/1")
                        .contentType("application/json")
                        .content("""
                            {
                              "area": 88,
                              "notes": null
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.area").value(88))
                .andExpect(jsonPath("$.notes").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.code").value("P501"))
                .andExpect(jsonPath("$.residentCount").value(2));
    }

    @Test
    void listsOnlyBooksOfRequestedApartment() throws Exception {
        mvc.perform(get("/apartments/1/household-books?size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].id").value(1))
                .andExpect(jsonPath("$.items[0].bookNo").value("BOOK-A"))
                .andExpect(jsonPath("$.items[0].apartmentId").value(1))
                .andExpect(jsonPath("$.items[0].closedOn").value(org.hamcrest.Matchers.nullValue()));
    }
}
