package congnghephanmem.backend.collection;

import congnghephanmem.backend.collection.dto.DebtDtos.DebtLineDto;
import congnghephanmem.backend.collection.dto.DebtDtos.DebtSummaryResponse;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.UtilityBill;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.FeeInvoiceRepository;
import congnghephanmem.backend.repository.RepresentativeHistoryRepository;
import congnghephanmem.backend.repository.UtilityBillRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Tra công nợ của một căn hộ đến hết một kỳ (C01). */
@Service
public class DebtService {
    private final ApartmentRepository apartments;
    private final RepresentativeHistoryRepository representatives;
    private final FeeInvoiceRepository feeInvoices;
    private final UtilityBillRepository utilityBills;

    public DebtService(
            ApartmentRepository apartments,
            RepresentativeHistoryRepository representatives,
            FeeInvoiceRepository feeInvoices,
            UtilityBillRepository utilityBills) {
        this.apartments = apartments;
        this.representatives = representatives;
        this.feeInvoices = feeInvoices;
        this.utilityBills = utilityBills;
    }

    @Transactional(readOnly = true)
    public DebtSummaryResponse getDebts(String apartmentCode, YearMonth throughPeriod) {
        if (apartmentCode == null || apartmentCode.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_APARTMENT_CODE",
                    "apartmentCode không được để trống");
        }
        String normalizedCode = apartmentCode.trim();
        Apartment apartment = apartments.findByCode(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ: " + normalizedCode));

        String representativeName = representatives.findByActiveApartmentId(apartment.id)
                .map(rep -> rep.residentName)
                .orElse(null);

        LocalDate cutoff = throughPeriod.atDay(1);
        List<DebtLineDto> items = new ArrayList<>();

        for (FeeInvoice inv : feeInvoices.findUnpaidByApartmentUpToPeriod(apartment.id, cutoff)) {
            BigDecimal outstanding = inv.amount.subtract(inv.paidAmount);
            items.add(new DebtLineDto(
                    "INVOICE",
                    inv.id,
                    YearMonth.from(inv.period).toString(),
                    inv.title,
                    inv.amount,
                    inv.paidAmount,
                    outstanding,
                    inv.status.name()
            ));
        }

        for (UtilityBill bill : utilityBills.findUnpaidByApartmentUpToPeriod(apartment.id, cutoff)) {
            BigDecimal outstanding = bill.amount.subtract(bill.paidAmount);
            items.add(new DebtLineDto(
                    "UTILITY",
                    bill.id,
                    YearMonth.from(bill.period).toString(),
                    UtilityType.valueOf(bill.utilityType).describe(bill.provider),
                    bill.amount,
                    bill.paidAmount,
                    outstanding,
                    bill.status.name()
            ));
        }

        BigDecimal totalOutstanding = items.stream()
                .map(DebtLineDto::outstanding)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new DebtSummaryResponse(
                apartment.id,
                apartment.code,
                representativeName,
                apartment.area,
                throughPeriod.toString(),
                items,
                totalOutstanding
        );
    }
}
