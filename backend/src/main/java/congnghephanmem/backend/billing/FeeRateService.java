package congnghephanmem.backend.billing;

import static congnghephanmem.backend.billing.BillingRules.invalid;
import static congnghephanmem.backend.billing.BillingRules.optionalText;
import static congnghephanmem.backend.billing.BillingRules.requireText;
import static congnghephanmem.backend.billing.BillingRules.required;

import congnghephanmem.backend.billing.FilteredQuery.Where;
import congnghephanmem.backend.billing.dto.FeeRateDtos.CreateRate;
import congnghephanmem.backend.billing.dto.FeeRateDtos.RateRow;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.FeeRate;
import congnghephanmem.backend.enums.RateCategory;
import congnghephanmem.backend.repository.FeeRateRepository;
import congnghephanmem.backend.security.CurrentStaff;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Đơn giá phí theo ngày hiệu lực (B01–B02). */
@Service
@Transactional(readOnly = true)
public class FeeRateService {
    private static final BigDecimal SERVICE_MIN = new BigDecimal("2500");
    private static final BigDecimal SERVICE_MAX = new BigDecimal("16500");
    private static final BigDecimal MANAGEMENT_MIN = new BigDecimal("7000");

    private final FeeRateRepository rates;
    private final FilteredQuery query;
    private final CurrentStaff currentStaff;

    public FeeRateService(FeeRateRepository rates, FilteredQuery query, CurrentStaff currentStaff) {
        this.rates = rates;
        this.query = query;
        this.currentStaff = currentStaff;
    }

    /** B01: lịch sử đơn giá; có {@code asOf} thì chỉ lấy bản hiệu lực gần nhất của từng loại tại ngày đó. */
    public PageResponse<RateRow> listRates(RateCategory category, LocalDate asOf, Pageable pageable) {
        Where where = new Where()
                .eq("x.category", "category", category == null ? null : category.name())
                .add("x.effectiveDate = (select max(r.effectiveDate) from FeeRate r"
                        + " where r.category = x.category and r.effectiveDate <= :asOf)", "asOf", asOf);
        Page<FeeRate> page = query.page(FeeRate.class, where, "x.effectiveDate desc, x.category asc, x.id desc", pageable);
        return PageResponse.from(page.map(FeeRateService::toRateRow));
    }

    /** B02: thêm phiên bản đơn giá mới. */
    @Transactional
    public RateRow createRate(CreateRate input) {
        RateCategory category = required(input.category(), "category");
        BigDecimal unitPrice = validateUnitPrice(category, required(input.unitPrice(), "unitPrice"));
        LocalDate effectiveDate = required(input.effectiveDate(), "effectiveDate");
        String decisionNo = requireText(input.decisionNo(), "decisionNo", 100);
        String note = optionalText(input.note(), "note", 255);

        if (rates.existsByCategoryAndEffectiveDate(category.name(), effectiveDate)) {
            throw new ApiException(HttpStatus.CONFLICT, "RATE_ALREADY_EXISTS",
                    "Đã có đơn giá " + category + " áp dụng từ ngày " + effectiveDate);
        }

        FeeRate rate = new FeeRate();
        rate.category = category.name();
        rate.unitPrice = unitPrice;
        rate.effectiveDate = effectiveDate;
        rate.decisionNo = decisionNo;
        rate.note = note;
        rate.updatedBy = currentStaff.id();
        rate.updatedAt = VnTime.nowUtc();
        return toRateRow(rates.saveAndFlush(rate));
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

    private static RateRow toRateRow(FeeRate r) {
        return new RateRow(r.id, RateCategory.valueOf(r.category), r.unitPrice, r.effectiveDate, r.decisionNo, r.note,
                r.updatedBy, VnTime.fromUtc(r.updatedAt));
    }
}
