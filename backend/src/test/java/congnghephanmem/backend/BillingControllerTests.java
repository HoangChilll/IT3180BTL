package congnghephanmem.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import congnghephanmem.backend.controller.BillingController;
import congnghephanmem.backend.dto.BillingDtos.CreateRate;
import congnghephanmem.backend.dto.BillingDtos.GenerationResult;
import congnghephanmem.backend.dto.BillingDtos.RateRow;
import congnghephanmem.backend.dto.BillingDtos.UpdateUtility;
import congnghephanmem.backend.dto.BillingDtos.UpdateVehicle;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.enums.RateCategory;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.service.BillingService;
import jakarta.persistence.LockTimeoutException;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.hibernate.exception.ConstraintViolationException;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** Kiểm tra tầng web của BillingController: định dạng JSON, mã lỗi và cách đọc body PATCH. Không cần cơ sở dữ liệu. */
@WebMvcTest(BillingController.class)
@AutoConfigureMockMvc(addFilters = false)
class BillingControllerTests {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private BillingService billing;

    @Test
    void generateReturnsYearMonthAsString() throws Exception {
        when(billing.generateInvoices(YearMonth.of(2026, 12)))
                .thenReturn(new GenerationResult(YearMonth.of(2026, 12), 6, 2));

        mvc.perform(post("/api/v1/fee-invoices/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"period\":\"2026-12\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.period").value("2026-12"))
                .andExpect(jsonPath("$.createdCount").value(6))
                .andExpect(jsonPath("$.skippedCount").value(2));
    }

    @Test
    void generateWithoutPeriodIsBadRequest() throws Exception {
        mvc.perform(post("/api/v1/fee-invoices/generate").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_BODY"));
    }

    @Test
    void rateListUsesPageShapeAndVietnamOffset() throws Exception {
        OffsetDateTime updatedAt = OffsetDateTime.of(2026, 12, 8, 10, 30, 0, 0, ZoneOffset.ofHours(7));
        RateRow row = new RateRow(1L, RateCategory.SERVICE, new BigDecimal("10000.00"), LocalDate.of(2026, 11, 1),
                "QD-01", null, 2L, updatedAt);
        when(billing.listRates(eq(RateCategory.SERVICE), isNull(), any()))
                .thenReturn(new PageResponse<>(List.of(row), 0, 20, 1, 1));

        mvc.perform(get("/api/v1/fee-rates").param("category", "SERVICE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].updatedAt").value("2026-12-08T10:30:00+07:00"))
                .andExpect(jsonPath("$.items[0].effectiveDate").value("2026-11-01"))
                .andExpect(jsonPath("$.items[0].note").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    void pageSizeIsCappedAt100() throws Exception {
        when(billing.listInvoices(any(), any(), any(), any(), any())).thenReturn(new PageResponse<>(List.of(), 0, 100, 0, 0));

        mvc.perform(get("/api/v1/fee-invoices").param("size", "500")).andExpect(status().isOk());

        verify(billing).listInvoices(null, null, null, null, PageRequest.of(0, 100));
    }

    @Test
    void invalidEnumQueryParameterIsValidationError() throws Exception {
        mvc.perform(get("/api/v1/fee-invoices").param("status", "DONE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void missingRequiredQueryParameterIsValidationError() throws Exception {
        mvc.perform(get("/api/v1/fee-statements").param("apartmentId", "1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message").value("Thiếu tham số period"));
    }

    @Test
    void businessErrorKeepsStatusAndCode() throws Exception {
        when(billing.createRate(any(CreateRate.class))).thenThrow(
                new ApiException(HttpStatus.CONFLICT, "RATE_ALREADY_EXISTS", "Đã có đơn giá"));

        mvc.perform(post("/api/v1/fee-rates")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"SERVICE\",\"unitPrice\":10000,\"effectiveDate\":\"2026-11-01\","
                                + "\"decisionNo\":\"QD\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("RATE_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.message").value("Đã có đơn giá"));
    }

    @Test
    void closeCampaignAcceptsOnlyClosed() throws Exception {
        mvc.perform(patch("/api/v1/donation-campaigns/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_BODY"));
    }

    @Test
    void patchDistinguishesExplicitNullFromMissingField() throws Exception {
        ArgumentCaptor<UpdateVehicle> vehicle = ArgumentCaptor.forClass(UpdateVehicle.class);
        mvc.perform(patch("/api/v1/vehicles/1").contentType(MediaType.APPLICATION_JSON).content("{\"brandModel\":null}"));
        mvc.perform(patch("/api/v1/vehicles/1").contentType(MediaType.APPLICATION_JSON).content("{\"ownerName\":\"A\"}"));
        verify(billing, times(2)).updateVehicle(eq(1L), vehicle.capture());
        assertThat(vehicle.getAllValues().get(0).brandModelPresent()).isTrue();
        assertThat(vehicle.getAllValues().get(0).brandModel()).isNull();
        assertThat(vehicle.getAllValues().get(1).brandModelPresent()).isFalse();
        assertThat(vehicle.getAllValues().get(1).ownerName()).isEqualTo("A");

        ArgumentCaptor<UpdateUtility> utility = ArgumentCaptor.forClass(UpdateUtility.class);
        mvc.perform(patch("/api/v1/utility-bills/2").contentType(MediaType.APPLICATION_JSON).content("{\"note\":null}"));
        verify(billing).updateUtilityBill(eq(2L), utility.capture());
        assertThat(utility.getValue().notePresent()).isTrue();
        assertThat(utility.getValue().note()).isNull();
        assertThat(utility.getValue().amount()).isNull();

        mvc.perform(patch("/api/v1/utility-bills/3").contentType(MediaType.APPLICATION_JSON).content("{\"amount\":5}"));
        verify(billing).updateUtilityBill(eq(3L), utility.capture());
        assertThat(utility.getValue().notePresent()).isFalse();
    }

    @Test
    void lockTimeoutFromEntityManagerIsConcurrentUpdate() throws Exception {
        when(billing.updateUtilityBill(eq(1L), any())).thenThrow(new LockTimeoutException("Lock wait timeout"));

        mvc.perform(patch("/api/v1/utility-bills/1").contentType(MediaType.APPLICATION_JSON).content("{\"amount\":1}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONCURRENT_UPDATE"));
    }

    @Test
    void untranslatedDuplicateKeyMapsToSpecificCode() throws Exception {
        SQLException duplicate = new SQLIntegrityConstraintViolationException(
                "Duplicate entry '29A1-123.45' for key 'vehicles.uq_vehicles_plate'", "23000", 1062);
        when(billing.createVehicle(any())).thenThrow(
                new ConstraintViolationException("could not execute statement", duplicate, "uq_vehicles_plate"));

        mvc.perform(post("/api/v1/vehicles").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LICENSE_PLATE_EXISTS"));
    }

    @Test
    void checkConstraintIsBadRequest() throws Exception {
        when(billing.createUtilityBill(any())).thenThrow(new DataIntegrityViolationException("check",
                new SQLException("Check constraint is violated", "HY000", 3819)));

        mvc.perform(post("/api/v1/utility-bills").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CONSTRAINT_VIOLATION"));
    }

    @Test
    void hugePageNumberDoesNotOverflowOffset() {
        Pageable pageable = BillingService.pageable(Integer.MAX_VALUE, 100);
        assertThat(pageable.getOffset()).isLessThanOrEqualTo(Integer.MAX_VALUE);
        assertThat(BillingService.pageable(-5, 0)).isEqualTo(PageRequest.of(0, 1));
    }
}
