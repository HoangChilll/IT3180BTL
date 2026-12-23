package congnghephanmem.backend.billing;

import static congnghephanmem.backend.billing.BillingRules.emptyPatch;
import static congnghephanmem.backend.billing.BillingRules.optionalText;
import static congnghephanmem.backend.billing.BillingRules.outstanding;
import static congnghephanmem.backend.billing.BillingRules.requireApartment;
import static congnghephanmem.backend.billing.BillingRules.requireText;
import static congnghephanmem.backend.billing.BillingRules.required;
import static congnghephanmem.backend.billing.BillingRules.validateMoney;

import congnghephanmem.backend.billing.FilteredQuery.Where;
import congnghephanmem.backend.billing.dto.UtilityBillDtos.CreateUtility;
import congnghephanmem.backend.billing.dto.UtilityBillDtos.UpdateUtility;
import congnghephanmem.backend.billing.dto.UtilityBillDtos.UtilityDetail;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.UtilityBill;
import congnghephanmem.backend.enums.PaymentStatus;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.UtilityBillRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Hóa đơn thu hộ điện, nước, Internet (V2-B05–V2-B08). */
@Service
@Transactional(readOnly = true)
public class UtilityBillService {
    private final UtilityBillRepository utilityBills;
    private final ApartmentRepository apartments;
    private final FilteredQuery query;

    public UtilityBillService(
            UtilityBillRepository utilityBills,
            ApartmentRepository apartments,
            FilteredQuery query) {
        this.utilityBills = utilityBills;
        this.apartments = apartments;
        this.query = query;
    }

    /** V2-B05: nhà cung cấp tìm theo chuỗi con, không phân biệt hoa thường. */
    public PageResponse<UtilityDetail> listUtilityBills(Long apartmentId, YearMonth period, UtilityType utilityType,
            String provider, PaymentStatus status, Pageable pageable) {
        Where where = new Where()
                .eq("x.apartmentId", "apartmentId", apartmentId)
                .eq("x.period", "period", period == null ? null : period.atDay(1))
                .eq("x.utilityType", "utilityType", utilityType == null ? null : utilityType.name())
                .contains("x.provider", "provider", provider)
                .eq("x.status", "status", status);
        Page<UtilityBill> page = query.page(UtilityBill.class, where, "x.period desc, x.apartmentId asc, x.id desc", pageable);
        return PageResponse.from(page.map(UtilityBillService::toUtility));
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
        requireApartment(apartments, apartmentId);
        ensureUtilityUnique(apartmentId, period.atDay(1), utilityType.name(), provider, null);

        UtilityBill bill = new UtilityBill();
        bill.apartmentId = apartmentId;
        bill.period = period.atDay(1);
        bill.utilityType = utilityType.name();
        bill.provider = provider;
        bill.amount = amount;
        bill.paidAmount = BigDecimal.ZERO;
        bill.note = note;
        bill.createdAt = VnTime.nowUtc();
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

        UtilityBill bill = utilityBills.findLockedById(id)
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
        utilityBills.flush();
        return toUtility(bill);
    }

    private void ensureUtilityUnique(Long apartmentId, LocalDate period, String utilityType, String provider,
            Long excludeId) {
        boolean taken = utilityBills.existsByApartmentIdAndPeriodAndUtilityTypeAndProviderAndIdNot(
                apartmentId, period, utilityType, provider, excludeId == null ? -1L : excludeId);
        if (taken) {
            throw new ApiException(HttpStatus.CONFLICT, "UTILITY_BILL_EXISTS",
                    "Căn hộ đã có hóa đơn " + utilityType + " của " + provider + " trong kỳ "
                            + YearMonth.from(period));
        }
    }

    private static UtilityDetail toUtility(UtilityBill u) {
        return new UtilityDetail(u.id, u.apartmentId, YearMonth.from(u.period), UtilityType.valueOf(u.utilityType),
                u.provider, u.amount, u.paidAmount, outstanding(u.amount, u.paidAmount), u.status, u.note,
                VnTime.fromUtc(u.createdAt));
    }

    private static ApiException utilityNotFound(long id) {
        return new ApiException(HttpStatus.NOT_FOUND, "UTILITY_BILL_NOT_FOUND",
                "Không tìm thấy hóa đơn thu hộ " + id);
    }
}
