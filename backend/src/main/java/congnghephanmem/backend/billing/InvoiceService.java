package congnghephanmem.backend.billing;

import static congnghephanmem.backend.billing.BillingRules.outstanding;
import static congnghephanmem.backend.billing.BillingRules.requireApartment;
import static congnghephanmem.backend.billing.BillingRules.required;

import congnghephanmem.backend.billing.FilteredQuery.Where;
import congnghephanmem.backend.billing.dto.InvoiceDtos.GenerationResult;
import congnghephanmem.backend.billing.dto.InvoiceDtos.InvoiceDetail;
import congnghephanmem.backend.billing.dto.InvoiceDtos.InvoiceLine;
import congnghephanmem.backend.billing.dto.InvoiceDtos.InvoiceRow;
import congnghephanmem.backend.billing.dto.InvoiceDtos.Statement;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.FeeInvoiceLine;
import congnghephanmem.backend.entity.FeeRate;
import congnghephanmem.backend.enums.FeeType;
import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.RateCategory;
import congnghephanmem.backend.enums.VehicleType;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.FeeInvoiceLineRepository;
import congnghephanmem.backend.repository.FeeInvoiceRepository;
import congnghephanmem.backend.repository.FeeRateRepository;
import congnghephanmem.backend.repository.VehicleRepository;
import congnghephanmem.backend.security.CurrentStaff;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Hóa đơn phí hằng tháng và bảng kê theo căn (B07–B10). */
@Service
@Transactional(readOnly = true)
public class InvoiceService {
    private final ApartmentRepository apartments;
    private final FeeRateRepository feeRates;
    private final FeeInvoiceRepository feeInvoices;
    private final FeeInvoiceLineRepository feeInvoiceLines;
    private final VehicleRepository vehicles;
    private final FilteredQuery query;
    private final CurrentStaff currentStaff;

    public InvoiceService(
            ApartmentRepository apartments,
            FeeRateRepository feeRates,
            FeeInvoiceRepository feeInvoices,
            FeeInvoiceLineRepository feeInvoiceLines,
            VehicleRepository vehicles,
            FilteredQuery query,
            CurrentStaff currentStaff) {
        this.apartments = apartments;
        this.feeRates = feeRates;
        this.feeInvoices = feeInvoices;
        this.feeInvoiceLines = feeInvoiceLines;
        this.vehicles = vehicles;
        this.query = query;
        this.currentStaff = currentStaff;
    }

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
        // Khóa căn hộ theo thứ tự id trước khi đọc, để hai lần lập cùng kỳ chạy tuần tự.
        List<Apartment> allApartments = apartments.lockAllOrderById();
        LocalDate periodStart = period.atDay(1);
        Set<String> existing = feeInvoices.findByPeriod(periodStart).stream()
                .map(invoice -> invoiceKey(invoice.apartmentId, invoice.feeType))
                .collect(Collectors.toSet());
        Map<Long, Map<VehicleType, Long>> parked = parkedVehicles(period);

        Function<RateCategory, FeeRate> rateFor = ratesEffectiveOn(periodStart);
        long userId = currentStaff.id();
        LocalDateTime now = VnTime.nowUtc();
        int created = 0;
        int skipped = 0;
        for (Apartment apartment : allApartments) {
            for (FeeType feeType : FeeType.values()) {
                if (existing.contains(invoiceKey(apartment.id, feeType.name()))) {
                    skipped++;
                    continue;
                }
                List<PendingLine> lines = linesFor(feeType, apartment, parked, rateFor);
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
        Page<FeeInvoice> page = query.page(FeeInvoice.class, where, "x.period desc, x.apartmentId asc, x.id asc", pageable);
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
                invoice.generatedBy, VnTime.fromUtc(invoice.generatedAt), lines);
    }

    /** B10: tổng hợp hóa đơn phí của một căn trong một tháng. */
    public Statement getStatement(long apartmentId, YearMonth period) {
        Apartment apartment = requireApartment(apartments, apartmentId);
        List<InvoiceRow> rows = feeInvoices.findByApartmentIdAndPeriod(apartmentId, period.atDay(1)).stream()
                .sorted(Comparator.comparing((FeeInvoice i) -> FeeType.valueOf(i.feeType)).thenComparing(i -> i.id))
                .map(i -> toInvoiceRow(i, apartment.code))
                .toList();
        BigDecimal total = sum(rows, InvoiceRow::amount);
        BigDecimal paid = sum(rows, InvoiceRow::paidAmount);
        return new Statement(apartment.id, apartment.code, period, rows, total, paid, total.subtract(paid));
    }

    /** Đơn giá có hiệu lực vào ngày đầu kỳ, mỗi loại chỉ đọc một lần. Thiếu đơn giá cần dùng thì báo lỗi. */
    private Function<RateCategory, FeeRate> ratesEffectiveOn(LocalDate periodStart) {
        Map<RateCategory, FeeRate> cache = new EnumMap<>(RateCategory.class);
        return category -> cache.computeIfAbsent(category,
                c -> feeRates.findFirstByCategoryAndEffectiveDateLessThanEqualOrderByEffectiveDateDesc(
                                c.name(), periodStart)
                        .orElseThrow(() -> new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "RATE_NOT_CONFIGURED",
                                "Chưa có đơn giá " + c + " hiệu lực vào ngày " + periodStart)));
    }

    /** Các dòng của một hóa đơn; rỗng khi căn hộ không phát sinh loại phí này. */
    private static List<PendingLine> linesFor(FeeType feeType, Apartment apartment,
            Map<Long, Map<VehicleType, Long>> parked, Function<RateCategory, FeeRate> rateFor) {
        return switch (feeType) {
            case SERVICE -> List.of(new PendingLine(rateFor.apply(RateCategory.SERVICE),
                    "Dịch vụ theo diện tích", apartment.area, "m²"));
            case MANAGEMENT -> List.of(new PendingLine(rateFor.apply(RateCategory.MANAGEMENT),
                    "Quản lý theo diện tích", apartment.area, "m²"));
            case PARKING -> parkingLines(parked.getOrDefault(apartment.id, Map.of()), rateFor);
        };
    }

    private record PendingLine(FeeRate rate, String description, BigDecimal quantity, String unitLabel) {
        /** Cùng công thức với cột sinh {@code fee_invoice_lines.amount = ROUND(quantity * unit_price, 0)}. */
        BigDecimal amount() {
            return quantity.multiply(rate.unitPrice).setScale(0, RoundingMode.HALF_UP);
        }
    }

    /** Số xe theo căn và loại có gửi trong kỳ: đăng ký trước cuối kỳ và chưa ngừng trước đầu kỳ. */
    private Map<Long, Map<VehicleType, Long>> parkedVehicles(YearMonth period) {
        Map<Long, Map<VehicleType, Long>> result = new HashMap<>();
        for (var count : vehicles.countParked(period.atDay(1), period.atEndOfMonth())) {
            result.computeIfAbsent(count.getApartmentId(), k -> new EnumMap<>(VehicleType.class))
                    .put(VehicleType.valueOf(count.getVehicleType()), count.getTotal());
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

    private static String invoiceTitle(FeeType feeType, YearMonth period) {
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

    private Map<Long, String> apartmentCodes(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return apartments.findAllById(new HashSet<>(ids)).stream()
                .collect(Collectors.toMap(a -> a.id, a -> a.code));
    }

    private static InvoiceRow toInvoiceRow(FeeInvoice i, String apartmentCode) {
        return new InvoiceRow(i.id, i.apartmentId, apartmentCode, YearMonth.from(i.period), FeeType.valueOf(i.feeType),
                i.title, i.amount, i.paidAmount, outstanding(i.amount, i.paidAmount), i.status);
    }

    private static <T> BigDecimal sum(List<T> rows, Function<T, BigDecimal> field) {
        return rows.stream().map(field).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
