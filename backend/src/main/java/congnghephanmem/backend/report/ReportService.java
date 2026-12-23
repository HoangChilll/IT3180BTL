package congnghephanmem.backend.report;

import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.DonationCampaign;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.Receipt;
import congnghephanmem.backend.entity.ReceiptItem;
import congnghephanmem.backend.report.dto.ReportDtos.ApartmentBalanceReportResponse;
import congnghephanmem.backend.report.dto.ReportDtos.BalanceRowDto;
import congnghephanmem.backend.report.dto.ReportDtos.CollectionBucketDto;
import congnghephanmem.backend.report.dto.ReportDtos.CollectionReportResponse;
import congnghephanmem.backend.report.dto.ReportDtos.DonationReportResponse;
import congnghephanmem.backend.report.dto.ReportDtos.DonorApartmentDto;
import congnghephanmem.backend.report.dto.ReportDtos.DonorRowDto;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.DonationCampaignRepository;
import congnghephanmem.backend.repository.FeeInvoiceRepository;
import congnghephanmem.backend.repository.ReceiptItemRepository;
import congnghephanmem.backend.repository.ReceiptRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Tổng hợp số liệu báo cáo thu tiền, công nợ và đóng góp (C06–C08). */
@Service
@Transactional(readOnly = true)
public class ReportService {
    /** Giới hạn khoảng kỳ của C06 để một request không tạo hàng triệu nhóm. */
    private static final int MAX_REPORT_MONTHS = 120;
    private static final Set<String> BALANCE_STATUSES = Set.of("NOT_BILLED", "UNPAID", "PARTIAL", "PAID");

    private final ApartmentRepository apartments;
    private final FeeInvoiceRepository feeInvoices;
    private final ReceiptRepository receipts;
    private final ReceiptItemRepository receiptItems;
    private final DonationCampaignRepository campaigns;

    public ReportService(
            ApartmentRepository apartments,
            FeeInvoiceRepository feeInvoices,
            ReceiptRepository receipts,
            ReceiptItemRepository receiptItems,
            DonationCampaignRepository campaigns) {
        this.apartments = apartments;
        this.feeInvoices = feeInvoices;
        this.receipts = receipts;
        this.receiptItems = receiptItems;
        this.campaigns = campaigns;
    }

    /** C06: đối chiếu phải thu, đã phân bổ và thực thu theo tháng hoặc quý. */
    public CollectionReportResponse getCollectionsReport(
            YearMonth fromPeriod,
            YearMonth toPeriod,
            String groupBy,
            LocalDate asOf,
            Short floor,
            String apartmentType
    ) {
        String effectiveGroupBy = (groupBy == null || groupBy.isBlank())
                ? "month"
                : groupBy.trim().toLowerCase(Locale.ROOT);
        if (!"month".equals(effectiveGroupBy) && !"quarter".equals(effectiveGroupBy)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_GROUP_BY", "groupBy phải là month hoặc quarter");
        }
        if (fromPeriod.isAfter(toPeriod)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PERIOD_RANGE",
                    "fromPeriod không được sau toPeriod");
        }
        if (fromPeriod.plusMonths(MAX_REPORT_MONTHS - 1).isBefore(toPeriod)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PERIOD_RANGE",
                    "Khoảng kỳ báo cáo tối đa " + MAX_REPORT_MONTHS + " tháng");
        }
        LocalDate effectiveAsOf = asOf != null ? asOf : VnTime.today();
        LocalDateTime asOfEndUtc = VnTime.endOfDayUtc(effectiveAsOf);

        Set<Long> apartmentIds = filterApartments(floor, apartmentType).stream()
                .map(a -> a.id)
                .collect(Collectors.toSet());

        Map<String, BucketAccumulator> buckets = new LinkedHashMap<>();
        for (YearMonth period = fromPeriod; !period.isAfter(toPeriod); period = period.plusMonths(1)) {
            buckets.computeIfAbsent(toBucketKey(period, effectiveGroupBy), k -> new BucketAccumulator());
        }
        addBilledAndAllocated(buckets, fromPeriod, toPeriod, effectiveGroupBy, asOfEndUtc, apartmentIds);
        addCashReceived(buckets, fromPeriod, toPeriod, effectiveGroupBy, asOfEndUtc, apartmentIds);

        List<CollectionBucketDto> rows = buckets.entrySet().stream()
                .map(e -> e.getValue().toDto(e.getKey()))
                .toList();

        return new CollectionReportResponse(
                fromPeriod.toString(),
                toPeriod.toString(),
                effectiveGroupBy,
                effectiveAsOf,
                rows
        );
    }

    /** C07: công nợ một kỳ của từng căn hộ tính đến ngày chốt. */
    public ApartmentBalanceReportResponse getApartmentBalancesReport(
            YearMonth period,
            LocalDate asOf,
            Short floor,
            String apartmentType,
            String status,
            Pageable pageable
    ) {
        String normalizedStatus = (status == null || status.isBlank())
                ? null
                : status.trim().toUpperCase(Locale.ROOT);
        if (normalizedStatus != null && !BALANCE_STATUSES.contains(normalizedStatus)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STATUS",
                    "status phải là một trong: NOT_BILLED, UNPAID, PARTIAL, PAID");
        }
        LocalDate effectiveAsOf = asOf != null ? asOf : VnTime.today();
        LocalDateTime asOfEndUtc = VnTime.endOfDayUtc(effectiveAsOf);

        List<Apartment> matching = filterApartments(floor, apartmentType).stream()
                .sorted(Comparator.comparing(a -> a.code))
                .toList();

        List<FeeInvoice> periodInvoices = feeInvoices.findByPeriod(period.atDay(1));
        Map<Long, List<FeeInvoice>> invoicesByApt = periodInvoices.stream()
                .collect(Collectors.groupingBy(inv -> inv.apartmentId));

        Map<Long, BigDecimal> paidByInvoiceId = Map.of();
        if (!periodInvoices.isEmpty()) {
            List<Long> invoiceIds = periodInvoices.stream().map(inv -> inv.id).toList();
            paidByInvoiceId = receiptItems.findInvoiceItemsUpTo(invoiceIds, asOfEndUtc).stream()
                    .collect(Collectors.groupingBy(
                            ri -> ri.invoiceId,
                            Collectors.reducing(BigDecimal.ZERO, ri -> ri.amount, BigDecimal::add)
                    ));
        }

        List<BalanceRowDto> allRows = new ArrayList<>();
        BigDecimal totalBilled = BigDecimal.ZERO;
        BigDecimal totalPaid = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;

        for (Apartment apt : matching) {
            List<FeeInvoice> aptInvoices = invoicesByApt.getOrDefault(apt.id, List.of());
            BigDecimal billed = aptInvoices.stream().map(i -> i.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal paid = BigDecimal.ZERO;
            for (FeeInvoice inv : aptInvoices) {
                paid = paid.add(paidByInvoiceId.getOrDefault(inv.id, BigDecimal.ZERO));
            }
            BigDecimal outstanding = billed.subtract(paid);
            String rowStatus = balanceStatus(!aptInvoices.isEmpty(), paid, outstanding);
            if (normalizedStatus != null && !normalizedStatus.equals(rowStatus)) {
                continue;
            }

            allRows.add(new BalanceRowDto(
                    apt.id,
                    apt.code,
                    apt.floor,
                    apt.apartmentType,
                    billed,
                    paid,
                    outstanding,
                    rowStatus
            ));
            totalBilled = totalBilled.add(billed);
            totalPaid = totalPaid.add(paid);
            totalOutstanding = totalOutstanding.add(outstanding);
        }

        PageImpl<BalanceRowDto> page;
        if (pageable.isUnpaged()) {
            page = new PageImpl<>(allRows);
        } else {
            int start = (int) Math.min(pageable.getOffset(), allRows.size());
            int end = Math.min(start + pageable.getPageSize(), allRows.size());
            page = new PageImpl<>(allRows.subList(start, end), pageable, allRows.size());
        }

        return new ApartmentBalanceReportResponse(
                period.toString(),
                effectiveAsOf,
                PageResponse.from(page),
                totalBilled,
                totalPaid,
                totalOutstanding
        );
    }

    /** C08: danh sách đóng góp. Bản {@code bulletin} chỉ gồm người đồng ý công khai. */
    public DonationReportResponse getDonationsReport(Long campaignId, String audience) {
        String effectiveAudience = (audience == null || audience.isBlank())
                ? "internal"
                : audience.trim().toLowerCase(Locale.ROOT);
        if (!"internal".equals(effectiveAudience) && !"bulletin".equals(effectiveAudience)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AUDIENCE", "audience phải là internal hoặc bulletin");
        }

        DonationCampaign campaign = campaigns.findById(campaignId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND",
                        "Không tìm thấy đợt đóng góp ID: " + campaignId));

        List<ReceiptItem> items = receiptItems.findByCampaignIdOrderByIdAsc(campaignId);
        List<Long> receiptIds = items.stream().map(i -> i.receiptId).distinct().toList();
        Map<Long, Receipt> receiptMap = receiptIds.isEmpty()
                ? Map.of()
                : receipts.findAllById(receiptIds).stream().collect(Collectors.toMap(r -> r.id, r -> r));

        List<DonorRowDto> entries = new ArrayList<>();
        Map<String, BigDecimal> byAptMap = new LinkedHashMap<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (ReceiptItem item : items) {
            Receipt r = receiptMap.get(item.receiptId);
            if (r == null) {
                continue;
            }
            if ("bulletin".equals(effectiveAudience) && !Boolean.TRUE.equals(r.allowPublicDisclosure)) {
                continue;
            }
            entries.add(new DonorRowDto(
                    r.apartmentCodeSnapshot,
                    r.payerName,
                    VnTime.fromUtc(r.paymentDate),
                    item.amount
            ));
            byAptMap.merge(r.apartmentCodeSnapshot, item.amount, BigDecimal::add);
            totalAmount = totalAmount.add(item.amount);
        }

        List<DonorApartmentDto> byApartment = byAptMap.entrySet().stream()
                .map(e -> new DonorApartmentDto(e.getKey(), e.getValue()))
                .toList();

        return new DonationReportResponse(
                campaign.id,
                campaign.name,
                effectiveAudience,
                entries,
                byApartment,
                totalAmount
        );
    }

    /** Phải thu của từng nhóm kỳ và phần tiền đã phân bổ vào đúng các hóa đơn đó tính đến ngày chốt. */
    private void addBilledAndAllocated(Map<String, BucketAccumulator> buckets, YearMonth fromPeriod,
            YearMonth toPeriod, String groupBy, LocalDateTime asOfEndUtc, Set<Long> apartmentIds) {
        Map<Long, BucketAccumulator> bucketByInvoice = new HashMap<>();
        for (FeeInvoice invoice : feeInvoices.findByPeriodBetween(fromPeriod.atDay(1), toPeriod.atDay(1))) {
            if (!apartmentIds.contains(invoice.apartmentId)) continue;
            BucketAccumulator bucket = buckets.get(toBucketKey(YearMonth.from(invoice.period), groupBy));
            bucket.billed = bucket.billed.add(invoice.amount);
            bucketByInvoice.put(invoice.id, bucket);
        }
        if (bucketByInvoice.isEmpty()) return;
        for (ReceiptItem item : receiptItems.findInvoiceItemsUpTo(
                new ArrayList<>(bucketByInvoice.keySet()), asOfEndUtc)) {
            BucketAccumulator bucket = bucketByInvoice.get(item.invoiceId);
            bucket.allocatedToInvoices = bucket.allocatedToInvoices.add(item.amount);
        }
    }

    /** Tiền thực thu, xếp theo tháng nộp tiền chứ không theo kỳ của hóa đơn. */
    private void addCashReceived(Map<String, BucketAccumulator> buckets, YearMonth fromPeriod,
            YearMonth toPeriod, String groupBy, LocalDateTime asOfEndUtc, Set<Long> apartmentIds) {
        Map<Long, Receipt> receiptById = receipts
                .findByPaymentDateBetween(VnTime.startOfDayUtc(fromPeriod.atDay(1)), asOfEndUtc).stream()
                .filter(r -> apartmentIds.contains(r.apartmentId))
                .collect(Collectors.toMap(r -> r.id, r -> r));
        if (receiptById.isEmpty()) return;
        for (ReceiptItem item : receiptItems.findByReceiptIdIn(new ArrayList<>(receiptById.keySet()))) {
            YearMonth paidIn = YearMonth.from(VnTime.fromUtc(receiptById.get(item.receiptId).paymentDate));
            // Một quý có thể kéo dài quá toPeriod; tiền thu sau toPeriod không thuộc khoảng báo cáo.
            if (paidIn.isAfter(toPeriod)) continue;
            BucketAccumulator bucket = buckets.get(toBucketKey(paidIn, groupBy));
            switch (item.sourceKind) {
                case "INVOICE" -> bucket.cashFees = bucket.cashFees.add(item.amount);
                case "UTILITY" -> bucket.cashUtilities = bucket.cashUtilities.add(item.amount);
                case "DONATION" -> bucket.cashDonations = bucket.cashDonations.add(item.amount);
                default -> throw new IllegalStateException("sourceKind không hợp lệ: " + item.sourceKind);
            }
        }
    }

    private static String balanceStatus(boolean billed, BigDecimal paid, BigDecimal outstanding) {
        if (!billed) return "NOT_BILLED";
        if (paid.signum() == 0) return "UNPAID";
        return outstanding.signum() > 0 ? "PARTIAL" : "PAID";
    }

    private List<Apartment> filterApartments(Short floor, String apartmentType) {
        return apartments.findAll().stream()
                .filter(a -> floor == null || Objects.equals(a.floor, floor))
                .filter(a -> apartmentType == null || apartmentType.isBlank() || Objects.equals(a.apartmentType, apartmentType))
                .toList();
    }

    private static String toBucketKey(YearMonth ym, String groupBy) {
        if ("quarter".equals(groupBy)) {
            int q = (ym.getMonthValue() - 1) / 3 + 1;
            return ym.getYear() + "-Q" + q;
        }
        return ym.toString();
    }

    private static final class BucketAccumulator {
        BigDecimal billed = BigDecimal.ZERO;
        BigDecimal allocatedToInvoices = BigDecimal.ZERO;
        BigDecimal cashFees = BigDecimal.ZERO;
        BigDecimal cashUtilities = BigDecimal.ZERO;
        BigDecimal cashDonations = BigDecimal.ZERO;

        CollectionBucketDto toDto(String bucket) {
            BigDecimal outstanding = billed.subtract(allocatedToInvoices);
            BigDecimal percent = billed.compareTo(BigDecimal.ZERO) == 0
                    ? null
                    : allocatedToInvoices.multiply(BigDecimal.valueOf(100))
                            .divide(billed, 2, RoundingMode.HALF_UP);
            BigDecimal cashTotal = cashFees.add(cashUtilities).add(cashDonations);
            return new CollectionBucketDto(
                    bucket, billed, allocatedToInvoices, outstanding, percent,
                    cashFees, cashUtilities, cashDonations, cashTotal
            );
        }
    }
}
