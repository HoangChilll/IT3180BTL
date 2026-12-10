package congnghephanmem.backend.service;

import congnghephanmem.backend.dto.BillingDtos.Campaign;
import congnghephanmem.backend.dto.BillingDtos.CreateCampaign;
import congnghephanmem.backend.dto.BillingDtos.CreateRate;
import congnghephanmem.backend.dto.BillingDtos.CreateUtility;
import congnghephanmem.backend.dto.BillingDtos.CreateVehicle;
import congnghephanmem.backend.dto.BillingDtos.GenerationResult;
import congnghephanmem.backend.dto.BillingDtos.InvoiceDetail;
import congnghephanmem.backend.dto.BillingDtos.InvoiceLine;
import congnghephanmem.backend.dto.BillingDtos.InvoiceRow;
import congnghephanmem.backend.dto.BillingDtos.RateRow;
import congnghephanmem.backend.dto.BillingDtos.Statement;
import congnghephanmem.backend.dto.BillingDtos.UpdateCampaign;
import congnghephanmem.backend.dto.BillingDtos.UpdateUtility;
import congnghephanmem.backend.dto.BillingDtos.UpdateVehicle;
import congnghephanmem.backend.dto.BillingDtos.UtilityDetail;
import congnghephanmem.backend.dto.BillingDtos.VehicleDetail;
import congnghephanmem.backend.dto.PageResponse;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.DonationCampaign;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.FeeInvoiceLine;
import congnghephanmem.backend.entity.FeeRate;
import congnghephanmem.backend.entity.UtilityBill;
import congnghephanmem.backend.entity.Vehicle;
import congnghephanmem.backend.enums.CampaignStatus;
import congnghephanmem.backend.enums.FeeType;
import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.RateCategory;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.enums.VehicleStatus;
import congnghephanmem.backend.enums.VehicleType;
import congnghephanmem.backend.exception.ApiException;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.DonationCampaignRepository;
import congnghephanmem.backend.repository.FeeInvoiceLineRepository;
import congnghephanmem.backend.repository.FeeInvoiceRepository;
import congnghephanmem.backend.repository.FeeRateRepository;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.repository.UtilityBillRepository;
import congnghephanmem.backend.repository.VehicleRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nghiệp vụ đơn giá, đợt đóng góp, hóa đơn phí (B01–B10) và xe, hóa đơn thu hộ (V2-B01–V2-B08).
 *
 * <p>Cột {@code datetime} trong cơ sở dữ liệu lưu giờ UTC; API trả ISODateTime theo giờ Việt Nam (+07:00).
 */
@Service
@Transactional(readOnly = true)
public class BillingService {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static final int MAX_PAGE_SIZE = 100;

    private static final BigDecimal SERVICE_MIN = new BigDecimal("2500");
    private static final BigDecimal SERVICE_MAX = new BigDecimal("16500");
    private static final BigDecimal MANAGEMENT_MIN = new BigDecimal("7000");

    private static final String ACTIVE = "ACTIVE";
    private static final String CLOSED = "CLOSED";
    private static final String INACTIVE = "INACTIVE";

    @PersistenceContext
    private EntityManager em;

    private final ApartmentRepository apartments;
    private final FeeRateRepository feeRates;
    private final FeeInvoiceRepository feeInvoices;
    private final FeeInvoiceLineRepository feeInvoiceLines;
    private final DonationCampaignRepository campaigns;
    private final VehicleRepository vehicles;
    private final UtilityBillRepository utilityBills;
    private final UserRepository users;
    private final long auditUserId;

    public BillingService(
            ApartmentRepository apartments,
            FeeRateRepository feeRates,
            FeeInvoiceRepository feeInvoices,
            FeeInvoiceLineRepository feeInvoiceLines,
            DonationCampaignRepository campaigns,
            VehicleRepository vehicles,
            UtilityBillRepository utilityBills,
            UserRepository users,
            @Value("${billing.audit-user-id:2}") long auditUserId) {
        this.apartments = apartments;
        this.feeRates = feeRates;
        this.feeInvoices = feeInvoices;
        this.feeInvoiceLines = feeInvoiceLines;
        this.campaigns = campaigns;
        this.vehicles = vehicles;
        this.utilityBills = utilityBills;
        this.users = users;
        this.auditUserId = auditUserId;
    }

    /** Trang mặc định 0, 20 dòng; tối đa 100 dòng mỗi trang. Số trang được giới hạn để offset không tràn {@code int}. */
    public static Pageable pageable(int page, int size) {
        int safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, size));
        int safePage = Math.min(Math.max(0, page), Integer.MAX_VALUE / safeSize - 1);
        return PageRequest.of(safePage, safeSize);
    }

    // =====================================================================
    // Đơn giá
    // =====================================================================

    /** B01: lịch sử đơn giá; có {@code asOf} thì chỉ lấy bản hiệu lực gần nhất của từng loại tại ngày đó. */
    public PageResponse<RateRow> listRates(RateCategory category, LocalDate asOf, Pageable pageable) {
        Where where = new Where()
                .eq("x.category", "category", category == null ? null : category.name())
                .add("x.effectiveDate = (select max(r.effectiveDate) from FeeRate r"
                        + " where r.category = x.category and r.effectiveDate <= :asOf)", "asOf", asOf);
        Page<FeeRate> page = page(FeeRate.class, where, "x.effectiveDate desc, x.category asc, x.id desc", pageable);
        return PageResponse.from(page.map(BillingService::toRateRow));
    }

    /** B02: thêm phiên bản đơn giá mới. */
    @Transactional
    public RateRow createRate(CreateRate input) {
        RateCategory category = required(input.category(), "category");
        BigDecimal unitPrice = validateUnitPrice(category, required(input.unitPrice(), "unitPrice"));
        LocalDate effectiveDate = required(input.effectiveDate(), "effectiveDate");
        String decisionNo = requireText(input.decisionNo(), "decisionNo", 100);
        String note = optionalText(input.note(), "note", 255);

        if (exists("select count(x) from FeeRate x where x.category = ?1 and x.effectiveDate = ?2",
                category.name(), effectiveDate)) {
            throw new ApiException(HttpStatus.CONFLICT, "RATE_ALREADY_EXISTS",
                    "Đã có đơn giá " + category + " áp dụng từ ngày " + effectiveDate);
        }

        FeeRate rate = new FeeRate();
        rate.category = category.name();
        rate.unitPrice = unitPrice;
        rate.effectiveDate = effectiveDate;
        rate.decisionNo = decisionNo;
        rate.note = note;
        rate.updatedBy = currentUserId();
        rate.updatedAt = nowUtc();
        return toRateRow(feeRates.saveAndFlush(rate));
    }

    // =====================================================================
    // Đợt đóng góp
    // =====================================================================

    /** B03: tìm đợt đóng góp; {@code activeOn} chỉ lấy đợt đang mở có thời hạn chứa ngày đó. */
    public PageResponse<Campaign> listCampaigns(CampaignStatus status, LocalDate activeOn, Pageable pageable) {
        Where where = new Where()
                .eq("x.status", "status", status == null ? null : status.name())
                .add("x.status = 'ACTIVE' and x.startDate <= :activeOn and x.endDate >= :activeOn",
                        "activeOn", activeOn);
        Page<DonationCampaign> page = page(DonationCampaign.class, where, "x.startDate desc, x.id desc", pageable);
        return PageResponse.from(page.map(BillingService::toCampaign));
    }

    /** B04 */
    public Campaign getCampaign(long id) {
        return toCampaign(campaigns.findById(id).orElseThrow(() -> campaignNotFound(id)));
    }

    /** B05: tạo đợt đóng góp ở trạng thái {@code ACTIVE}. */
    @Transactional
    public Campaign createCampaign(CreateCampaign input) {
        DonationCampaign campaign = new DonationCampaign();
        campaign.name = requireText(input.name(), "name", 255);
        campaign.purpose = requireText(input.purpose(), "purpose", 500);
        campaign.organizer = requireText(input.organizer(), "organizer", 255);
        campaign.startDate = required(input.startDate(), "startDate");
        campaign.endDate = required(input.endDate(), "endDate");
        requireDateOrder(campaign.startDate, campaign.endDate);
        campaign.status = ACTIVE;
        campaign.createdBy = currentUserId();
        campaign.createdAt = nowUtc();
        return toCampaign(campaigns.saveAndFlush(campaign));
    }

    /**
     * B06: sửa thông tin hoặc đóng đợt. Khóa dòng đợt đóng góp như C02 khi thu tiền, nên khoản thu ghi sau khi
     * đóng đợt sẽ thấy trạng thái {@code CLOSED}.
     */
    @Transactional
    public Campaign updateCampaign(long id, UpdateCampaign input) {
        boolean editsInfo = input.name() != null || input.purpose() != null || input.organizer() != null
                || input.startDate() != null || input.endDate() != null;
        if (!editsInfo && input.status() == null) {
            throw emptyPatch();
        }

        DonationCampaign campaign = Optional
                .ofNullable(em.find(DonationCampaign.class, id, LockModeType.PESSIMISTIC_WRITE))
                .orElseThrow(() -> campaignNotFound(id));

        if (CLOSED.equals(campaign.status)) {
            if (editsInfo) {
                throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CLOSED",
                        "Đợt đóng góp đã đóng, không thể sửa thông tin");
            }
            return toCampaign(campaign);
        }

        if (input.name() != null) {
            campaign.name = requireText(input.name(), "name", 255);
        }
        if (input.purpose() != null) {
            campaign.purpose = requireText(input.purpose(), "purpose", 500);
        }
        if (input.organizer() != null) {
            campaign.organizer = requireText(input.organizer(), "organizer", 255);
        }
        LocalDate startDate = input.startDate() != null ? input.startDate() : campaign.startDate;
        LocalDate endDate = input.endDate() != null ? input.endDate() : campaign.endDate;
        requireDateOrder(startDate, endDate);
        campaign.startDate = startDate;
        campaign.endDate = endDate;
        if (input.status() != null) {
            campaign.status = CLOSED;
        }
        em.flush();
        return toCampaign(campaign);
    }

    // =====================================================================
    // Hóa đơn phí
    // =====================================================================

    /**
     * B07: lập hóa đơn phí của kỳ cho mọi căn hộ.
     *
     * <ul>
     *   <li>Mỗi căn có hóa đơn {@code SERVICE} và {@code MANAGEMENT} theo diện tích; căn có xe gửi trong kỳ có thêm
     *       hóa đơn {@code PARKING} với một dòng cho mỗi loại xe.</li>
     *   <li>Đơn giá là phiên bản có hiệu lực vào ngày đầu kỳ. Thiếu đơn giá cần dùng thì không lập hóa đơn nào.</li>
     *   <li>Hóa đơn đã có của kỳ được giữ nguyên và tính vào {@code skippedCount}.</li>
     * </ul>
     *
     * <p>Các dòng căn hộ được khóa theo thứ tự id trước khi đọc dữ liệu, nên hai lần lập cùng kỳ chạy tuần tự và
     * diện tích không đổi giữa lúc đọc và lúc ghi.
     */
    @Transactional
    public GenerationResult generateInvoices(YearMonth period) {
        required(period, "period");
        List<Apartment> allApartments = em
                .createQuery("select a from Apartment a order by a.id", Apartment.class)
                .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                .getResultList();

        LocalDate periodStart = period.atDay(1);
        Set<String> existing = new HashSet<>();
        for (Object[] row : em.createQuery(
                        "select f.apartmentId, f.feeType from FeeInvoice f where f.period = :period", Object[].class)
                .setParameter("period", periodStart)
                .getResultList()) {
            existing.add(invoiceKey((Long) row[0], (String) row[1]));
        }
        Map<Long, Map<VehicleType, Long>> parked = parkedVehicles(period);

        Map<RateCategory, FeeRate> rateCache = new EnumMap<>(RateCategory.class);
        Function<RateCategory, FeeRate> rateFor = category -> rateCache.computeIfAbsent(category,
                c -> feeRates.findFirstByCategoryAndEffectiveDateLessThanEqualOrderByEffectiveDateDesc(
                                c.name(), periodStart)
                        .orElseThrow(() -> new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "RATE_NOT_CONFIGURED",
                                "Chưa có đơn giá " + c + " hiệu lực vào ngày " + periodStart)));

        long userId = currentUserId();
        LocalDateTime now = nowUtc();
        int created = 0;
        int skipped = 0;
        for (Apartment apartment : allApartments) {
            for (FeeType feeType : FeeType.values()) {
                if (existing.contains(invoiceKey(apartment.id, feeType.name()))) {
                    skipped++;
                    continue;
                }
                List<PendingLine> lines = switch (feeType) {
                    case SERVICE -> List.of(new PendingLine(rateFor.apply(RateCategory.SERVICE),
                            "Dịch vụ theo diện tích", apartment.area, "m²"));
                    case MANAGEMENT -> List.of(new PendingLine(rateFor.apply(RateCategory.MANAGEMENT),
                            "Quản lý theo diện tích", apartment.area, "m²"));
                    case PARKING -> parkingLines(parked.getOrDefault(apartment.id, Map.of()), rateFor);
                };
                if (!lines.isEmpty()) {
                    insertInvoice(apartment, period, feeType, lines, userId, now);
                    created++;
                }
            }
        }
        return new GenerationResult(period, created, skipped);
    }

    /** B08 */
    public PageResponse<InvoiceRow> listInvoices(
            Long apartmentId, YearMonth period, FeeType feeType, PaymentStatus status, Pageable pageable) {
        Where where = new Where()
                .eq("x.apartmentId", "apartmentId", apartmentId)
                .eq("x.period", "period", period == null ? null : period.atDay(1))
                .eq("x.feeType", "feeType", feeType == null ? null : feeType.name())
                .eq("x.status", "status", status);
        Page<FeeInvoice> page = page(FeeInvoice.class, where, "x.period desc, x.apartmentId asc, x.id asc", pageable);
        Map<Long, String> codes = apartmentCodes(page.getContent().stream().map(i -> i.apartmentId).toList());
        return PageResponse.from(page.map(i -> toInvoiceRow(i, codes.get(i.apartmentId))));
    }

    /** B09 */
    public InvoiceDetail getInvoice(long id) {
        FeeInvoice invoice = feeInvoices.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                "INVOICE_NOT_FOUND", "Không tìm thấy hóa đơn phí " + id));
        String code = apartments.findById(invoice.apartmentId).map(a -> a.code).orElse(null);
        List<InvoiceLine> lines = feeInvoiceLines.findByInvoiceIdOrderByIdAsc(id).stream()
                .map(l -> new InvoiceLine(l.id, l.rateId, l.description, l.quantity, l.unitLabel, l.unitPrice, l.amount))
                .toList();
        return new InvoiceDetail(invoice.id, invoice.apartmentId, code, YearMonth.from(invoice.period),
                FeeType.valueOf(invoice.feeType), invoice.title, invoice.amount, invoice.paidAmount,
                outstanding(invoice.amount, invoice.paidAmount), invoice.status, invoice.areaSnapshot,
                invoice.generatedBy, toVnTime(invoice.generatedAt), lines);
    }

    /** B10: tổng hợp hóa đơn phí của một căn trong một tháng. */
    public Statement getStatement(long apartmentId, YearMonth period) {
        Apartment apartment = findApartment(apartmentId);
        List<InvoiceRow> rows = feeInvoices.findByApartmentIdAndPeriod(apartmentId, period.atDay(1)).stream()
                .sorted(Comparator.comparing((FeeInvoice i) -> FeeType.valueOf(i.feeType)).thenComparing(i -> i.id))
                .map(i -> toInvoiceRow(i, apartment.code))
                .toList();
        BigDecimal total = sum(rows, InvoiceRow::amount);
        BigDecimal paid = sum(rows, InvoiceRow::paidAmount);
        return new Statement(apartment.id, apartment.code, period, rows, total, paid, total.subtract(paid));
    }

    // =====================================================================
    // Xe (giai đoạn 2)
    // =====================================================================

    /** V2-B01: tìm xe; biển số tìm theo chuỗi con, không phân biệt hoa thường. */
    public PageResponse<VehicleDetail> listVehicles(
            Long apartmentId, String licensePlate, VehicleType vehicleType, VehicleStatus status, Pageable pageable) {
        Where where = new Where()
                .eq("x.apartmentId", "apartmentId", apartmentId)
                .contains("x.licensePlate", "licensePlate", licensePlate)
                .eq("x.vehicleType", "vehicleType", vehicleType == null ? null : vehicleType.name())
                .eq("x.status", "status", status == null ? null : status.name());
        Page<Vehicle> page = page(Vehicle.class, where, "x.registeredDate desc, x.id desc", pageable);
        return PageResponse.from(page.map(BillingService::toVehicle));
    }

    /** V2-B02: đăng ký xe ở trạng thái {@code ACTIVE}. Biển số được chuẩn hóa thành chữ hoa. */
    @Transactional
    public VehicleDetail createVehicle(CreateVehicle input) {
        Long apartmentId = required(input.apartmentId(), "apartmentId");
        VehicleType vehicleType = required(input.vehicleType(), "vehicleType");
        String plate = normalizePlate(input.licensePlate());
        String ownerName = requireText(input.ownerName(), "ownerName", 100);
        LocalDate registeredDate = required(input.registeredDate(), "registeredDate");
        String brandModel = optionalText(input.brandModel(), "brandModel", 100);
        findApartment(apartmentId);
        if (vehicles.findByLicensePlate(plate).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "LICENSE_PLATE_EXISTS",
                    "Biển số " + plate + " đã được đăng ký");
        }

        Vehicle vehicle = new Vehicle();
        vehicle.apartmentId = apartmentId;
        vehicle.vehicleType = vehicleType.name();
        vehicle.licensePlate = plate;
        vehicle.ownerName = ownerName;
        vehicle.registeredDate = registeredDate;
        vehicle.brandModel = brandModel;
        vehicle.status = ACTIVE;
        return toVehicle(vehicles.saveAndFlush(vehicle));
    }

    /** V2-B03 */
    public VehicleDetail getVehicle(long id) {
        return toVehicle(findVehicle(id));
    }

    /**
     * V2-B04: sửa chủ xe, nhãn hiệu hoặc ngừng gửi xe. Ngừng gửi cần cả {@code status=INACTIVE} và {@code endDate}.
     *
     * <p>Gửi {@code status=ACTIVE} cho xe đã ngừng là gửi lại xe: {@code registeredDate} thành ngày hôm nay và
     * {@code endDate} được xóa. Bảng {@code vehicles} chỉ lưu một khoảng gửi xe, nên giữ ngày đăng ký cũ sẽ làm các
     * tháng đã ngừng bị tính phí khi B07 lập bù những kỳ đó.
     */
    @Transactional
    public VehicleDetail updateVehicle(long id, UpdateVehicle input) {
        if (input.ownerName() == null && !input.brandModelPresent() && input.status() == null
                && input.endDate() == null) {
            throw emptyPatch();
        }
        if (input.endDate() != null && input.status() != VehicleStatus.INACTIVE) {
            throw invalid("endDate chỉ được gửi cùng status=INACTIVE");
        }
        if (input.status() == VehicleStatus.INACTIVE && input.endDate() == null) {
            throw invalid("Ngừng gửi xe cần có endDate");
        }

        Vehicle vehicle = Optional.ofNullable(em.find(Vehicle.class, id, LockModeType.PESSIMISTIC_WRITE))
                .orElseThrow(() -> vehicleNotFound(id));
        if (input.ownerName() != null) {
            vehicle.ownerName = requireText(input.ownerName(), "ownerName", 100);
        }
        if (input.brandModelPresent()) {
            vehicle.brandModel = optionalText(input.brandModel(), "brandModel", 100);
        }
        if (input.status() == VehicleStatus.INACTIVE) {
            if (input.endDate().isBefore(vehicle.registeredDate)) {
                throw invalid("endDate phải bằng hoặc sau ngày đăng ký " + vehicle.registeredDate);
            }
            vehicle.status = INACTIVE;
            vehicle.endDate = input.endDate();
        } else if (input.status() == VehicleStatus.ACTIVE && INACTIVE.equals(vehicle.status)) {
            vehicle.status = ACTIVE;
            vehicle.registeredDate = LocalDate.now(VN_ZONE);
            vehicle.endDate = null;
        }
        em.flush();
        return toVehicle(vehicle);
    }

    // =====================================================================
    // Hóa đơn thu hộ (giai đoạn 2)
    // =====================================================================

    /** V2-B05: nhà cung cấp tìm theo chuỗi con, không phân biệt hoa thường. */
    public PageResponse<UtilityDetail> listUtilityBills(Long apartmentId, YearMonth period, UtilityType utilityType,
            String provider, PaymentStatus status, Pageable pageable) {
        Where where = new Where()
                .eq("x.apartmentId", "apartmentId", apartmentId)
                .eq("x.period", "period", period == null ? null : period.atDay(1))
                .eq("x.utilityType", "utilityType", utilityType == null ? null : utilityType.name())
                .contains("x.provider", "provider", provider)
                .eq("x.status", "status", status);
        Page<UtilityBill> page = page(UtilityBill.class, where, "x.period desc, x.apartmentId asc, x.id desc", pageable);
        return PageResponse.from(page.map(BillingService::toUtility));
    }

    /** V2-B06: nhập hóa đơn thu hộ; số đã nộp ban đầu bằng 0. */
    @Transactional
    public UtilityDetail createUtilityBill(CreateUtility input) {
        Long apartmentId = required(input.apartmentId(), "apartmentId");
        YearMonth period = required(input.period(), "period");
        UtilityType utilityType = required(input.utilityType(), "utilityType");
        String provider = requireText(input.provider(), "provider", 100);
        BigDecimal amount = validateMoney(input.amount(), "amount");
        String note = optionalText(input.note(), "note", 255);
        findApartment(apartmentId);
        ensureUtilityUnique(apartmentId, period.atDay(1), utilityType.name(), provider, null);

        UtilityBill bill = new UtilityBill();
        bill.apartmentId = apartmentId;
        bill.period = period.atDay(1);
        bill.utilityType = utilityType.name();
        bill.provider = provider;
        bill.amount = amount;
        bill.paidAmount = BigDecimal.ZERO;
        bill.note = note;
        bill.createdAt = nowUtc();
        return toUtility(utilityBills.saveAndFlush(bill));
    }

    /** V2-B07 */
    public UtilityDetail getUtilityBill(long id) {
        return toUtility(utilityBills.findById(id).orElseThrow(() -> utilityNotFound(id)));
    }

    /**
     * V2-B08: trước lần thu đầu được sửa nhà cung cấp, số tiền và ghi chú; sau khi đã thu chỉ sửa ghi chú.
     * Khóa dòng hóa đơn như C02 khi thu tiền, nên không thể sửa số tiền song song với một lần thu.
     */
    @Transactional
    public UtilityDetail updateUtilityBill(long id, UpdateUtility input) {
        if (input.provider() == null && input.amount() == null && !input.notePresent()) {
            throw emptyPatch();
        }
        String provider = input.provider() == null ? null : requireText(input.provider(), "provider", 100);
        BigDecimal amount = input.amount() == null ? null : validateMoney(input.amount(), "amount");
        String note = optionalText(input.note(), "note", 255);

        UtilityBill bill = Optional.ofNullable(em.find(UtilityBill.class, id, LockModeType.PESSIMISTIC_WRITE))
                .orElseThrow(() -> utilityNotFound(id));
        boolean providerChanged = provider != null && !provider.equals(bill.provider);
        boolean amountChanged = amount != null && amount.compareTo(bill.amount) != 0;
        if ((providerChanged || amountChanged) && bill.paidAmount.signum() > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "UTILITY_BILL_HAS_PAYMENTS",
                    "Hóa đơn thu hộ đã được thu tiền, chỉ có thể sửa ghi chú");
        }
        if (providerChanged) {
            ensureUtilityUnique(bill.apartmentId, bill.period, bill.utilityType, provider, bill.id);
            bill.provider = provider;
        }
        if (amountChanged) {
            bill.amount = amount;
        }
        if (input.notePresent()) {
            bill.note = note;
        }
        em.flush();
        return toUtility(bill);
    }

    // =====================================================================
    // Lập hóa đơn
    // =====================================================================

    private record PendingLine(FeeRate rate, String description, BigDecimal quantity, String unitLabel) {
        /** Cùng công thức với cột sinh {@code fee_invoice_lines.amount = ROUND(quantity * unit_price, 0)}. */
        BigDecimal amount() {
            return quantity.multiply(rate.unitPrice).setScale(0, RoundingMode.HALF_UP);
        }
    }

    /** Số xe theo căn và loại có gửi trong kỳ: đăng ký trước cuối kỳ và chưa ngừng trước đầu kỳ. */
    private Map<Long, Map<VehicleType, Long>> parkedVehicles(YearMonth period) {
        Map<Long, Map<VehicleType, Long>> result = new HashMap<>();
        for (Object[] row : em.createQuery("""
                        select v.apartmentId, v.vehicleType, count(v) from Vehicle v
                        where v.registeredDate <= :periodEnd
                          and ((v.endDate is null and v.status = 'ACTIVE') or v.endDate >= :periodStart)
                        group by v.apartmentId, v.vehicleType
                        """, Object[].class)
                .setParameter("periodStart", period.atDay(1))
                .setParameter("periodEnd", period.atEndOfMonth())
                .getResultList()) {
            result.computeIfAbsent((Long) row[0], k -> new EnumMap<>(VehicleType.class))
                    .put(VehicleType.valueOf((String) row[1]), (Long) row[2]);
        }
        return result;
    }

    private static List<PendingLine> parkingLines(
            Map<VehicleType, Long> counts, Function<RateCategory, FeeRate> rateFor) {
        List<PendingLine> lines = new ArrayList<>();
        long motorbikes = counts.getOrDefault(VehicleType.MOTORBIKE, 0L);
        long cars = counts.getOrDefault(VehicleType.CAR, 0L);
        if (motorbikes > 0) {
            lines.add(new PendingLine(rateFor.apply(RateCategory.MOTORBIKE), "Gửi xe máy",
                    BigDecimal.valueOf(motorbikes), "xe"));
        }
        if (cars > 0) {
            lines.add(new PendingLine(rateFor.apply(RateCategory.CAR), "Gửi ô tô", BigDecimal.valueOf(cars), "xe"));
        }
        return lines;
    }

    private void insertInvoice(Apartment apartment, YearMonth period, FeeType feeType, List<PendingLine> lines,
            long userId, LocalDateTime now) {
        FeeInvoice invoice = new FeeInvoice();
        invoice.apartmentId = apartment.id;
        invoice.period = period.atDay(1);
        invoice.feeType = feeType.name();
        invoice.title = invoiceTitle(feeType, period);
        invoice.areaSnapshot = apartment.area;
        invoice.amount = lines.stream().map(PendingLine::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        invoice.paidAmount = BigDecimal.ZERO;
        invoice.generatedBy = userId;
        invoice.generatedAt = now;
        feeInvoices.save(invoice);

        for (PendingLine pending : lines) {
            FeeInvoiceLine line = new FeeInvoiceLine();
            line.invoiceId = invoice.id;
            line.rateId = pending.rate().id;
            line.description = pending.description();
            line.quantity = pending.quantity();
            line.unitPrice = pending.rate().unitPrice;
            line.unitLabel = pending.unitLabel();
            feeInvoiceLines.save(line);
        }
    }

    static String invoiceTitle(FeeType feeType, YearMonth period) {
        String name = switch (feeType) {
            case SERVICE -> "Phí dịch vụ";
            case MANAGEMENT -> "Phí quản lý";
            case PARKING -> "Phí gửi xe";
        };
        return String.format("%s tháng %02d/%d", name, period.getMonthValue(), period.getYear());
    }

    private static String invoiceKey(Long apartmentId, String feeType) {
        return apartmentId + ":" + feeType;
    }

    // =====================================================================
    // Tra cứu và kiểm tra dữ liệu
    // =====================================================================

    private Apartment findApartment(long id) {
        return apartments.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ " + id));
    }

    private Vehicle findVehicle(long id) {
        return vehicles.findById(id).orElseThrow(() -> vehicleNotFound(id));
    }

    private Map<Long, String> apartmentCodes(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return apartments.findAllById(new HashSet<>(ids)).stream()
                .collect(Collectors.toMap(a -> a.id, a -> a.code));
    }

    private void ensureUtilityUnique(Long apartmentId, LocalDate period, String utilityType, String provider,
            Long excludeId) {
        boolean taken = exists("select count(x) from UtilityBill x where x.apartmentId = ?1 and x.period = ?2"
                        + " and x.utilityType = ?3 and x.provider = ?4 and x.id <> ?5",
                apartmentId, period, utilityType, provider, excludeId == null ? -1L : excludeId);
        if (taken) {
            throw new ApiException(HttpStatus.CONFLICT, "UTILITY_BILL_EXISTS",
                    "Căn hộ đã có hóa đơn " + utilityType + " của " + provider + " trong kỳ "
                            + YearMonth.from(period));
        }
    }

    /**
     * Người thao tác ghi vào {@code updatedBy}, {@code createdBy}, {@code generatedBy}.
     * TODO: lấy từ người đăng nhập khi ghép phần xác thực (mục 6 của kế hoạch API).
     */
    private long currentUserId() {
        if (!users.existsById(auditUserId)) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "AUDIT_USER_MISSING",
                    "Chưa cấu hình cán bộ thao tác hợp lệ (billing.audit-user-id=" + auditUserId + ")");
        }
        return auditUserId;
    }

    private static BigDecimal validateUnitPrice(RateCategory category, BigDecimal price) {
        if (price.stripTrailingZeros().scale() > 2 || price.precision() - price.scale() > 13) {
            throw invalid("unitPrice có tối đa 13 chữ số phần nguyên và 2 chữ số thập phân");
        }
        boolean valid = switch (category) {
            case SERVICE -> price.compareTo(SERVICE_MIN) >= 0 && price.compareTo(SERVICE_MAX) <= 0;
            case MANAGEMENT -> price.compareTo(MANAGEMENT_MIN) >= 0;
            case MOTORBIKE, CAR -> price.signum() > 0;
        };
        if (!valid) {
            throw invalid(switch (category) {
                case SERVICE -> "Đơn giá SERVICE phải từ 2.500 đến 16.500 đ/m²";
                case MANAGEMENT -> "Đơn giá MANAGEMENT phải từ 7.000 đ/m²";
                case MOTORBIKE, CAR -> "Đơn giá gửi xe phải lớn hơn 0";
            });
        }
        return price.setScale(2, RoundingMode.UNNECESSARY);
    }

    /** Số tiền theo đồng: số nguyên dương, tối đa 15 chữ số. */
    private static BigDecimal validateMoney(BigDecimal value, String field) {
        required(value, field);
        if (value.signum() <= 0 || value.stripTrailingZeros().scale() > 0) {
            throw invalid(field + " phải là số đồng nguyên dương");
        }
        BigDecimal money = value.setScale(0, RoundingMode.UNNECESSARY);
        if (money.precision() > 15) {
            throw invalid(field + " vượt quá 15 chữ số");
        }
        return money;
    }

    private static String normalizePlate(String plate) {
        String value = requireText(plate, "licensePlate", 20);
        return value.replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }

    private static void requireDateOrder(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw invalid("endDate phải bằng hoặc sau startDate");
        }
    }

    private static <T> T required(T value, String field) {
        if (value == null) {
            throw invalid("Thiếu " + field);
        }
        return value;
    }

    private static String requireText(String value, String field, int maxLength) {
        String text = optionalText(value, field, maxLength);
        if (text == null) {
            throw invalid("Thiếu " + field);
        }
        return text;
    }

    /** Cắt khoảng trắng hai đầu; chuỗi rỗng coi như {@code null}. */
    private static String optionalText(String value, String field, int maxLength) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String text = value.strip();
        if (text.length() > maxLength) {
            throw invalid(field + " dài tối đa " + maxLength + " ký tự");
        }
        return text;
    }

    private static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message);
    }

    private static ApiException emptyPatch() {
        return new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_PATCH", "Cần gửi ít nhất một trường cần sửa");
    }

    private static ApiException campaignNotFound(long id) {
        return new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Không tìm thấy đợt đóng góp " + id);
    }

    private static ApiException vehicleNotFound(long id) {
        return new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Không tìm thấy xe " + id);
    }

    private static ApiException utilityNotFound(long id) {
        return new ApiException(HttpStatus.NOT_FOUND, "UTILITY_BILL_NOT_FOUND",
                "Không tìm thấy hóa đơn thu hộ " + id);
    }

    // =====================================================================
    // Truy vấn động có phân trang
    // =====================================================================

    /** Điều kiện lọc tùy chọn: bỏ qua điều kiện khi giá trị lọc là {@code null} hoặc chuỗi rỗng. */
    private static final class Where {
        private final List<String> clauses = new ArrayList<>();
        private final Map<String, Object> params = new LinkedHashMap<>();

        Where eq(String path, String param, Object value) {
            return add(path + " = :" + param, param, value);
        }

        Where contains(String path, String param, String value) {
            if (value == null || value.isBlank()) {
                return this;
            }
            String escaped = value.strip().toLowerCase(Locale.ROOT)
                    .replace("!", "!!").replace("%", "!%").replace("_", "!_");
            return add("lower(" + path + ") like :" + param + " escape '!'", param, "%" + escaped + "%");
        }

        Where add(String clause, String param, Object value) {
            if (value != null) {
                clauses.add(clause);
                params.put(param, value);
            }
            return this;
        }

        String jpql() {
            return clauses.isEmpty() ? "" : " where " + String.join(" and ", clauses);
        }
    }

    private <T> Page<T> page(Class<T> type, Where where, String orderBy, Pageable pageable) {
        String from = " from " + type.getSimpleName() + " x" + where.jpql();
        TypedQuery<Long> count = em.createQuery("select count(x)" + from, Long.class);
        TypedQuery<T> rows = em.createQuery("select x" + from + " order by " + orderBy, type);
        where.params.forEach((name, value) -> {
            count.setParameter(name, value);
            rows.setParameter(name, value);
        });
        rows.setFirstResult((int) pageable.getOffset()).setMaxResults(pageable.getPageSize());
        return new PageImpl<>(rows.getResultList(), pageable, count.getSingleResult());
    }

    private boolean exists(String countJpql, Object... params) {
        TypedQuery<Long> query = em.createQuery(countJpql, Long.class);
        for (int i = 0; i < params.length; i++) {
            query.setParameter(i + 1, params[i]);
        }
        return query.getSingleResult() > 0;
    }

    // =====================================================================
    // Chuyển entity sang DTO
    // =====================================================================

    private static RateRow toRateRow(FeeRate r) {
        return new RateRow(r.id, RateCategory.valueOf(r.category), r.unitPrice, r.effectiveDate, r.decisionNo, r.note,
                r.updatedBy, toVnTime(r.updatedAt));
    }

    private static Campaign toCampaign(DonationCampaign c) {
        return new Campaign(c.id, c.name, c.purpose, c.organizer, c.startDate, c.endDate,
                CampaignStatus.valueOf(c.status), c.createdBy, toVnTime(c.createdAt));
    }

    private static InvoiceRow toInvoiceRow(FeeInvoice i, String apartmentCode) {
        return new InvoiceRow(i.id, i.apartmentId, apartmentCode, YearMonth.from(i.period), FeeType.valueOf(i.feeType),
                i.title, i.amount, i.paidAmount, outstanding(i.amount, i.paidAmount), i.status);
    }

    private static VehicleDetail toVehicle(Vehicle v) {
        return new VehicleDetail(v.id, v.apartmentId, VehicleType.valueOf(v.vehicleType), v.licensePlate, v.ownerName,
                v.registeredDate, v.brandModel, v.endDate, VehicleStatus.valueOf(v.status));
    }

    private static UtilityDetail toUtility(UtilityBill u) {
        return new UtilityDetail(u.id, u.apartmentId, YearMonth.from(u.period), UtilityType.valueOf(u.utilityType),
                u.provider, u.amount, u.paidAmount, outstanding(u.amount, u.paidAmount), u.status, u.note,
                toVnTime(u.createdAt));
    }

    private static BigDecimal outstanding(BigDecimal amount, BigDecimal paid) {
        return amount.subtract(paid);
    }

    private static <T> BigDecimal sum(List<T> rows, Function<T, BigDecimal> field) {
        return rows.stream().map(field).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC).withNano(0);
    }

    static OffsetDateTime toVnTime(LocalDateTime utc) {
        return utc == null ? null : utc.atOffset(ZoneOffset.UTC).atZoneSameInstant(VN_ZONE).toOffsetDateTime();
    }
}
