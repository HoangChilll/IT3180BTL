package congnghephanmem.backend.controller;

import congnghephanmem.backend.dto.BillingDtos.Campaign;
import congnghephanmem.backend.dto.BillingDtos.CreateCampaign;
import congnghephanmem.backend.dto.BillingDtos.CreateRate;
import congnghephanmem.backend.dto.BillingDtos.CreateUtility;
import congnghephanmem.backend.dto.BillingDtos.CreateVehicle;
import congnghephanmem.backend.dto.BillingDtos.GenerationResult;
import congnghephanmem.backend.dto.BillingDtos.InvoiceDetail;
import congnghephanmem.backend.dto.BillingDtos.InvoiceRow;
import congnghephanmem.backend.dto.BillingDtos.RateRow;
import congnghephanmem.backend.dto.BillingDtos.Statement;
import congnghephanmem.backend.dto.BillingDtos.UpdateCampaign;
import congnghephanmem.backend.dto.BillingDtos.UpdateUtility;
import congnghephanmem.backend.dto.BillingDtos.UpdateVehicle;
import congnghephanmem.backend.dto.BillingDtos.UtilityDetail;
import congnghephanmem.backend.dto.BillingDtos.VehicleDetail;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.dto.request.BillingPeriodRequest;
import congnghephanmem.backend.enums.CampaignStatus;
import congnghephanmem.backend.enums.FeeType;
import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.RateCategory;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.enums.VehicleStatus;
import congnghephanmem.backend.enums.VehicleType;
import congnghephanmem.backend.service.BillingService;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Đơn giá, đợt đóng góp, hóa đơn phí (B01–B10) và xe, hóa đơn thu hộ (V2-B01–V2-B08). */
@RestController
@RequestMapping("/api/v1")
public class BillingController {

    private final BillingService billing;

    public BillingController(BillingService billing) {
        this.billing = billing;
    }

    // ---- Đơn giá ----

    /** B01 */
    @GetMapping("/fee-rates")
    public PageResponse<RateRow> listRates(
            @RequestParam(required = false) RateCategory category,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate asOf,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return billing.listRates(category, asOf, BillingService.pageable(page, size));
    }

    /** B02 */
    @PostMapping("/fee-rates")
    @ResponseStatus(HttpStatus.CREATED)
    public RateRow createRate(@RequestBody CreateRate body) {
        return billing.createRate(body);
    }

    // ---- Đợt đóng góp ----

    /** B03 */
    @GetMapping("/donation-campaigns")
    public PageResponse<Campaign> listCampaigns(
            @RequestParam(required = false) CampaignStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate activeOn,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return billing.listCampaigns(status, activeOn, BillingService.pageable(page, size));
    }

    /** B04 */
    @GetMapping("/donation-campaigns/{id}")
    public Campaign getCampaign(@PathVariable long id) {
        return billing.getCampaign(id);
    }

    /** B05 */
    @PostMapping("/donation-campaigns")
    @ResponseStatus(HttpStatus.CREATED)
    public Campaign createCampaign(@RequestBody CreateCampaign body) {
        return billing.createCampaign(body);
    }

    /** B06 */
    @PatchMapping("/donation-campaigns/{id}")
    public Campaign updateCampaign(@PathVariable long id, @RequestBody UpdateCampaign body) {
        return billing.updateCampaign(id, body);
    }

    // ---- Hóa đơn phí ----

    /** B07 */
    @PostMapping("/fee-invoices/generate")
    public GenerationResult generateInvoices(@RequestBody BillingPeriodRequest body) {
        return billing.generateInvoices(body.period());
    }

    /** B08 */
    @GetMapping("/fee-invoices")
    public PageResponse<InvoiceRow> listInvoices(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) YearMonth period,
            @RequestParam(required = false) FeeType feeType,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return billing.listInvoices(apartmentId, period, feeType, status, BillingService.pageable(page, size));
    }

    /** B09 */
    @GetMapping("/fee-invoices/{id}")
    public InvoiceDetail getInvoice(@PathVariable long id) {
        return billing.getInvoice(id);
    }

    /** B10 */
    @GetMapping("/fee-statements")
    public Statement getStatement(@RequestParam long apartmentId, @RequestParam YearMonth period) {
        return billing.getStatement(apartmentId, period);
    }

    // ---- Xe (giai đoạn 2) ----

    /** V2-B01 */
    @GetMapping("/vehicles")
    public PageResponse<VehicleDetail> listVehicles(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) String licensePlate,
            @RequestParam(required = false) VehicleType vehicleType,
            @RequestParam(required = false) VehicleStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return billing.listVehicles(apartmentId, licensePlate, vehicleType, status,
                BillingService.pageable(page, size));
    }

    /** V2-B02 */
    @PostMapping("/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public VehicleDetail createVehicle(@RequestBody CreateVehicle body) {
        return billing.createVehicle(body);
    }

    /** V2-B03 */
    @GetMapping("/vehicles/{id}")
    public VehicleDetail getVehicle(@PathVariable long id) {
        return billing.getVehicle(id);
    }

    /** V2-B04 */
    @PatchMapping("/vehicles/{id}")
    public VehicleDetail updateVehicle(@PathVariable long id, @RequestBody UpdateVehicle body) {
        return billing.updateVehicle(id, body);
    }

    // ---- Hóa đơn thu hộ (giai đoạn 2) ----

    /** V2-B05 */
    @GetMapping("/utility-bills")
    public PageResponse<UtilityDetail> listUtilityBills(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) YearMonth period,
            @RequestParam(required = false) UtilityType utilityType,
            @RequestParam(required = false) String provider,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return billing.listUtilityBills(apartmentId, period, utilityType, provider, status,
                BillingService.pageable(page, size));
    }

    /** V2-B06 */
    @PostMapping("/utility-bills")
    @ResponseStatus(HttpStatus.CREATED)
    public UtilityDetail createUtilityBill(@RequestBody CreateUtility body) {
        return billing.createUtilityBill(body);
    }

    /** V2-B07 */
    @GetMapping("/utility-bills/{id}")
    public UtilityDetail getUtilityBill(@PathVariable long id) {
        return billing.getUtilityBill(id);
    }

    /** V2-B08 */
    @PatchMapping("/utility-bills/{id}")
    public UtilityDetail updateUtilityBill(@PathVariable long id, @RequestBody UpdateUtility body) {
        return billing.updateUtilityBill(id, body);
    }
}
