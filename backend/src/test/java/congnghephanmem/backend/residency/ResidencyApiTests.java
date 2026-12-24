package congnghephanmem.backend.residency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup;

import congnghephanmem.backend.support.ApiIntegrationSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.web.context.WebApplicationContext;

@Sql({"/staff-fixture.sql", "/residency-fixture.sql"})
class ResidencyApiTests extends ApiIntegrationSupport {
    @Autowired WebApplicationContext context;
    @Autowired jakarta.persistence.EntityManager em;

    /** Mọi request trong lớp này chạy với phiên của cán bộ ID 4 (staff-fixture.sql). */
    @BeforeEach
    void signIn() {
        mvc = webAppContextSetup(context)
                .apply(springSecurity())
                .defaultRequest(get("/").with(signedIn(4)))
                .build();
    }

    @Test
    void filtersApartmentsWithCurrentOccupants() throws Exception {
        mvc.perform(get("/api/v1/apartments?code=P501&floor=5&apartmentType=2PN&status=OCCUPIED&size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].code").value("P501"))
                .andExpect(jsonPath("$.items[0].residentCount").value(2))
                .andExpect(jsonPath("$.items[0].representativeName").value("An"));
    }

    @Test
    void readsApartmentDetails() throws Exception {
        mvc.perform(get("/api/v1/apartments/1"))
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
        mvc.perform(post("/api/v1/apartments")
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

        mvc.perform(post("/api/v1/apartments")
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

        mvc.perform(post("/api/v1/apartments")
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

        mvc.perform(post("/api/v1/apartments")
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

        mvc.perform(post("/api/v1/apartments")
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
        mvc.perform(patch("/api/v1/apartments/1")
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
        mvc.perform(get("/api/v1/apartments/1/household-books?size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].id").value(1))
                .andExpect(jsonPath("$.items[0].bookNo").value("BOOK-A"))
                .andExpect(jsonPath("$.items[0].apartmentId").value(1))
                .andExpect(jsonPath("$.items[0].closedOn").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void readsMembersEffectiveOnSpecifiedDay() throws Exception {
        mvc.perform(get("/api/v1/household-books/1?asOf=2020-01-03"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.asOf").value("2020-01-03"))
                .andExpect(jsonPath("$.representative.residentName").value("An"))
                .andExpect(jsonPath("$.members.length()").value(1))
                .andExpect(jsonPath("$.members[0].fullName").value("An"));

        mvc.perform(get("/api/v1/household-books/1?asOf=2020-02-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(2));
    }

    @Test
    void opensBookWithFirstRepresentativeAndNoMembers() throws Exception {
        mvc.perform(post("/api/v1/apartments/3/household-books")
                        .contentType("application/json")
                        .content("""
                            {
                              "bookNo": "BOOK-C",
                              "issuedOn": "2020-02-01",
                              "representative": {
                                "residentName": "Binh",
                                "cccd": "000000000002",
                                "phone": "0900000002"
                              }
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.bookNo").value("BOOK-C"))
                .andExpect(jsonPath("$.apartmentId").value(3))
                .andExpect(jsonPath("$.representative.residentName").value("Binh"))
                .andExpect(jsonPath("$.representative.effectiveDate").value("2020-02-01"))
                .andExpect(jsonPath("$.members.length()").value(0));
    }

    @Test
    void renamesBookAndPreservesIssueDate() throws Exception {
        mvc.perform(patch("/api/v1/household-books/1")
                        .contentType("application/json")
                        .content("""
                            {
                              "bookNo": "BOOK-NEW"
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.bookNo").value("BOOK-NEW"))
                .andExpect(jsonPath("$.issuedOn").value("2020-01-01"))
                .andExpect(jsonPath("$.closedOn").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void filtersRepresentativeHistoryByEffectiveDate() throws Exception {
        mvc.perform(get("/api/v1/apartments/1/representatives?asOf=2019-12-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mvc.perform(get("/api/v1/apartments/1/representatives?asOf=2020-01-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].residentName").value("An"))
                .andExpect(jsonPath("$.items[0].updatedBy").value(4));
    }

    @Test
    void changesRepresentativeFromEffectiveDate() throws Exception {
        mvc.perform(post("/api/v1/household-books/1/representative-changes")
                        .contentType("application/json")
                        .content("""
                            {
                              "residentName": "Binh",
                              "cccd": "000000000002",
                              "phone": "0900000002",
                              "effectiveDate": "2020-03-01"
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.apartmentId").value(1))
                .andExpect(jsonPath("$.residentName").value("Binh"))
                .andExpect(jsonPath("$.effectiveDate").value("2020-03-01"))
                .andExpect(jsonPath("$.updatedBy").value(4));

        mvc.perform(get("/api/v1/apartments/1/representatives?asOf=2020-02-29"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].residentName").value("An"));

        mvc.perform(get("/api/v1/apartments/1/representatives?asOf=2020-03-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].residentName").value("Binh"));
    }

    @Test
    void movesOnlySelectedMemberToSplitBook() throws Exception {
        mvc.perform(post("/api/v1/household-books/1/splits")
                        .contentType("application/json")
                        .content("""
                            {
                              "targetApartmentId": 3,
                              "bookNo": "SPLIT",
                              "effectiveDate": "2020-04-01",
                              "representative": {
                                "residentName": "Binh",
                                "cccd": "000000000002",
                                "phone": "0900000002"
                              },
                              "members": [
                                {
                                  "residentId": 2,
                                  "relationship": "HEAD"
                                }
                              ]
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sourceBookId").value(1))
                .andExpect(jsonPath("$.newBookId").isNumber())
                .andExpect(jsonPath("$.targetApartmentId").value(3))
                .andExpect(jsonPath("$.movedResidentIds.length()").value(1))
                .andExpect(jsonPath("$.movedResidentIds[0]").value(2));

        mvc.perform(get("/api/v1/household-books/1?asOf=2020-04-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(1))
                .andExpect(jsonPath("$.members[0].residentId").value(1));

        mvc.perform(get("/api/v1/residents/2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentId").value(3))
                .andExpect(jsonPath("$.relationship").value("HEAD"));
    }

    @Test
    void findsResidentByIdentityAndResidence() throws Exception {
        mvc.perform(get("/api/v1/residents?q=000000000001&apartmentId=1&householdBookId=1&residencyStatus=PERMANENT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].id").value(1))
                .andExpect(jsonPath("$.items[0].fullName").value("An"))
                .andExpect(jsonPath("$.items[0].relationship").value("HEAD"));
    }

    @Test
    void readsResidentProfileAndCurrentBook() throws Exception {
        mvc.perform(get("/api/v1/residents/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.fullName").value("An"))
                .andExpect(jsonPath("$.dob").value("1990-01-01"))
                .andExpect(jsonPath("$.gender").value("MALE"))
                .andExpect(jsonPath("$.apartmentId").value(1))
                .andExpect(jsonPath("$.householdBookId").value(1))
                .andExpect(jsonPath("$.phone").value("0900000001"))
                .andExpect(jsonPath("$.occupation").value("Teacher"))
                .andExpect(jsonPath("$.residencyStatus").value("PERMANENT"));
    }

    @Test
    void requiresOneResidentSourceAndAddsNewMember() throws Exception {
        mvc.perform(post("/api/v1/household-books/1/members")
                        .contentType("application/json")
                        .content("""
                            {
                              "fromDate": "2020-04-01",
                              "relationship": "OTHER",
                              "residencyStatus": "PERMANENT"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/household-books/1/members")
                        .contentType("application/json")
                        .content("""
                            {
                              "fromDate": "2020-04-01",
                              "relationship": "OTHER",
                              "residencyStatus": "PERMANENT",
                              "residentId": 1,
                              "newResident": {
                                "fullName": "Chi",
                                "cccd": "000000000003",
                                "gender": "FEMALE",
                                "dob": "2000-01-01"
                              }
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/household-books/1/members")
                        .contentType("application/json")
                        .content("""
                            {
                              "fromDate": "2020-04-01",
                              "relationship": "OTHER",
                              "residencyStatus": "PERMANENT",
                              "newResident": {
                                "fullName": "Chi",
                                "cccd": "000000000003",
                                "gender": "FEMALE",
                                "dob": "2000-01-01"
                              }
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.householdBookId").value(1))
                .andExpect(jsonPath("$.member.membershipId").isNumber())
                .andExpect(jsonPath("$.member.fromDate").value("2020-04-01"))
                .andExpect(jsonPath("$.resident.fullName").value("Chi"))
                .andExpect(jsonPath("$.resident.cccd").value("000000000003"))
                .andExpect(jsonPath("$.resident.householdBookId").value(1));
    }

    @Test
    void updatesResidentAndClearsOptionalContact() throws Exception {
        mvc.perform(patch("/api/v1/residents/1")
                        .contentType("application/json")
                        .content("""
                            {
                              "fullName": "An Le",
                              "phone": null
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("An Le"))
                .andExpect(jsonPath("$.phone").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.occupation").value("Teacher"))
                .andExpect(jsonPath("$.householdBookId").value(1));
    }

    @Test
    void recordsAbsenceUsingResidentSourceApartment() throws Exception {
        mvc.perform(post("/api/v1/residents/1/residency-events")
                        .contentType("application/json")
                        .content("""
                            {
                              "eventType": "ABSENT",
                              "reason": "Travel",
                              "fromDate": "2020-04-01",
                              "toDate": "2020-04-10"
                            }
                            """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.residentId").value(1))
                .andExpect(jsonPath("$.apartmentId").value(1))
                .andExpect(jsonPath("$.destinationApartmentId").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.eventType").value("ABSENT"))
                .andExpect(jsonPath("$.reason").value("Travel"))
                .andExpect(jsonPath("$.recordedBy").value(4))
                .andExpect(jsonPath("$.toDate").value("2020-04-10"));
    }

    @Test
    void filtersEventHistoryByStartDate() throws Exception {
        mvc.perform(get("/api/v1/residency-events?residentId=2&apartmentId=1&eventType=ABSENT&fromDate=2020-02-02&toDate=2020-02-02"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].residentId").value(2))
                .andExpect(jsonPath("$.items[0].fromDate").value("2020-02-02"))
                .andExpect(jsonPath("$.items[0].reason").value("Trip"));

        mvc.perform(get("/api/v1/residency-events?fromDate=2020-02-03&toDate=2020-02-04"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void allowsEndDateOnStartButNotBefore() throws Exception {
        mvc.perform(patch("/api/v1/residency-events/1")
                        .contentType("application/json")
                        .content("""
                            {
                              "toDate": "2020-02-01"
                            }
                            """))
                .andExpect(status().isBadRequest());

        mvc.perform(patch("/api/v1/residency-events/1")
                        .contentType("application/json")
                        .content("""
                            {
                              "toDate": "2020-02-02"
                            }
                            """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.eventType").value("ABSENT"))
                .andExpect(jsonPath("$.toDate").value("2020-02-02"))
                .andExpect(jsonPath("$.fromDate").value("2020-02-02"));
    }

    @Test
    void downloadsPrintableAbsenceDeclaration() throws Exception {
        byte[] pdf = mvc.perform(get("/api/v1/residency-events/1/declaration?format=pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andReturn().getResponse().getContentAsByteArray();
        var reader = new com.lowagie.text.pdf.PdfReader(pdf);
        try {
            org.junit.jupiter.api.Assertions.assertTrue(reader.getNumberOfPages() >= 1);
        } finally {
            reader.close();
        }
    }

    @Test
    void exportsEntireFilteredRosterDespitePageSize() throws Exception {
        mvc.perform(get("/api/v1/residency-reports/roster?asOf=2020-02-03&apartmentId=1&page=1&size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.asOf").value("2020-02-03"))
                .andExpect(jsonPath("$.rows.totalElements").value(2))
                .andExpect(jsonPath("$.rows.items.length()").value(1))
                .andExpect(jsonPath("$.rows.items[0].fullName").value("Binh"))
                .andExpect(jsonPath("$.rows.items[0].events[0].eventType").value("ABSENT"));

        byte[] xlsx = mvc.perform(get("/api/v1/residency-reports/roster?format=xlsx&asOf=2020-02-03&apartmentId=1&page=1&size=1"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .andReturn().getResponse().getContentAsByteArray();
        try (var workbook = new org.apache.poi.xssf.usermodel.XSSFWorkbook(new java.io.ByteArrayInputStream(xlsx))) {
            var residents = workbook.getSheetAt(0);
            org.junit.jupiter.api.Assertions.assertEquals(2, residents.getLastRowNum());
            org.junit.jupiter.api.Assertions.assertEquals("An", residents.getRow(1).getCell(2).getStringCellValue());
            org.junit.jupiter.api.Assertions.assertEquals("Binh", residents.getRow(2).getCell(2).getStringCellValue());
            org.junit.jupiter.api.Assertions.assertEquals(1, workbook.getSheetAt(1).getLastRowNum());
            // File cho người đọc: nhãn tiếng Việt, mã căn và ngày dd/MM/yyyy thay vì mã nội bộ
            assertThat(residents.getRow(1).getCell(0).getStringCellValue()).isEqualTo("03/02/2020");
            assertThat(residents.getRow(1).getCell(7).getStringCellValue()).isEqualTo("Chủ hộ");
            assertThat(residents.getRow(1).getCell(8).getStringCellValue()).isEqualTo("Thường trú");
            var event = workbook.getSheetAt(1).getRow(1);
            assertThat(event.getCell(2).getStringCellValue()).isEqualTo("P501");
            assertThat(event.getCell(4).getStringCellValue()).isEqualTo("Tạm vắng");
            assertThat(event.getCell(5).getStringCellValue()).isEqualTo("02/02/2020");
        }
    }

    @Test
    void splitDoesNotReopenFinishedTemporaryStay() throws Exception {
        db.update("UPDATE residents SET residency_status = 'TEMPORARY' WHERE id = 2");
        db.update("""
                INSERT INTO residency_events(resident_id, apartment_id, event_type, from_date, to_date, reason, recorded_by)
                VALUES (2, 1, 'TEMPORARY', '2020-01-10', '2020-03-01', 'Stay', 4)
                """);

        mvc.perform(post("/api/v1/household-books/1/splits")
                        .contentType("application/json")
                        .content("""
                            {
                              "targetApartmentId": 3,
                              "bookNo": "SPLIT",
                              "effectiveDate": "2020-04-01",
                              "representative": {
                                "residentName": "Binh",
                                "cccd": "000000000002",
                                "phone": "0900000002"
                              },
                              "members": [{"residentId": 2, "relationship": "HEAD"}]
                            }
                            """))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/v1/residents/2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.residencyStatus").value("PERMANENT"));
        mvc.perform(get("/api/v1/residency-events?residentId=2&eventType=TEMPORARY"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    private org.springframework.test.web.servlet.ResultActions send(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String json)
            throws Exception {
        return mvc.perform(request.contentType("application/json").content(json));
    }

    private void sync() {
        em.flush();
        em.clear();
    }

    private String apartmentStatus(long apartment) {
        sync();
        return db.queryForObject("SELECT status FROM apartments WHERE id = ?", String.class, apartment);
    }

    @Test
    void trimsApartmentCodeAndBookNumber() throws Exception {
        send(post("/api/v1/apartments"), "{\"code\":\" X-01 \",\"floor\":3,\"area\":50,\"apartmentType\":\"1PN\"}")
                .andExpect(jsonPath("$.code").value("X-01"));
        send(patch("/api/v1/apartments/3"), "{\"code\":\" P602 \"}").andExpect(jsonPath("$.code").value("P602"));
    }

    @Test
    void correctingCccdKeepsResidentAsRepresentative() throws Exception {
        send(patch("/api/v1/residents/1"), "{\"cccd\":\"000000000009\"}").andExpect(status().isOk());
        sync();
        String move = "{\"eventType\":\"MOVE\",\"fromDate\":\"2026-12-01\",\"reason\":\"x\"%s}";
        send(post("/api/v1/residents/1/residency-events"), move.formatted("")).andExpect(status().isBadRequest());
    }

    @Test
    void movingRepresentativeAfterCccdCorrectionEndsOldTerm() throws Exception {
        send(patch("/api/v1/residents/1"), "{\"cccd\":\"000000000009\"}").andExpect(status().isOk());
        sync();
        send(post("/api/v1/residents/1/residency-events"), """
                {"eventType":"MOVE","fromDate":"2026-12-01","reason":"x","replacementRepresentative":
                 {"residentName":"Binh","cccd":"000000000002","phone":"0900000002"}}""")
                .andExpect(status().isCreated());
        sync();
        assertThat(db.queryForObject(
                "SELECT resident_name FROM representative_history WHERE apartment_id = 1 AND end_date IS NULL",
                String.class)).isEqualTo("Binh");
    }

    @Test
    void rejectsOverlappingAbsencesButAllowsAdjacentOnes() throws Exception {
        String absent = "{\"eventType\":\"ABSENT\",\"fromDate\":\"%s\",\"toDate\":\"%s\",\"reason\":\"x\"}";
        var url = "/api/v1/residents/2/residency-events";
        send(post(url), absent.formatted("2020-02-05", "2020-02-09")).andExpect(status().isBadRequest());
        send(post(url), absent.formatted("2020-02-06", "2020-02-09")).andExpect(status().isCreated());
        sync();
        send(patch("/api/v1/residency-events/1"), "{\"toDate\":\"2020-02-06\"}").andExpect(status().isBadRequest());
        send(patch("/api/v1/residency-events/1"), "{\"toDate\":\"2020-02-04\"}").andExpect(status().isOk());
    }

    @Test
    void apartmentStatusFollowsOccupants() throws Exception {
        send(post("/api/v1/apartments/3/household-books"), """
                {"bookNo":"B-3","issuedOn":"2026-12-01","representative":
                 {"residentName":"Binh","cccd":"000000000002","phone":"0900000002"}}""").andExpect(status().isCreated());
        String to3 = "{\"eventType\":\"MOVE\",\"fromDate\":\"2026-12-02\",\"reason\":\"x\","
                + "\"destinationApartmentId\":3,\"destinationRelationship\":\"HEAD\"}";
        send(post("/api/v1/residents/2/residency-events"), to3).andExpect(status().isCreated());
        assertThat(apartmentStatus(3)).isEqualTo("OCCUPIED");
        assertThat(apartmentStatus(1)).isEqualTo("OCCUPIED");
        send(post("/api/v1/residents/1/residency-events"),
                "{\"eventType\":\"MOVE\",\"fromDate\":\"2026-12-02\",\"reason\":\"x\"}").andExpect(status().isCreated());
        assertThat(apartmentStatus(1)).isEqualTo("VACANT");
    }

    @Test
    void declarationPrintsStaffName() throws Exception {
        byte[] pdf = mvc.perform(get("/api/v1/residency-events/1/declaration")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        String text = new com.lowagie.text.pdf.parser.PdfTextExtractor(new com.lowagie.text.pdf.PdfReader(pdf))
                .getTextFromPage(1);
        assertThat(text).contains("Lan Nguyen", "02/02/2020");
    }
}
