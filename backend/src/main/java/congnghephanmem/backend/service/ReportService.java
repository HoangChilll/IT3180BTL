package congnghephanmem.backend.service;

import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.dto.ReportDtos.ApartmentBalanceReportResponse;
import congnghephanmem.backend.dto.ReportDtos.BalanceRowDto;
import congnghephanmem.backend.dto.ReportDtos.CollectionBucketDto;
import congnghephanmem.backend.dto.ReportDtos.CollectionReportResponse;
import congnghephanmem.backend.dto.ReportDtos.DonationReportResponse;
import congnghephanmem.backend.dto.ReportDtos.DonorApartmentDto;
import congnghephanmem.backend.dto.ReportDtos.DonorRowDto;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.DonationCampaign;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.Receipt;
import congnghephanmem.backend.entity.ReceiptItem;
import congnghephanmem.backend.common.error.ApiException;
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

/**
 * Service implementing collection, apartment balance, and donation reports (C06-C08).
 */
@Service
public class ReportService {
    /** Giới hạn khoảng kỳ của C06 để một request không tạo hàng triệu nhóm. */
    static final int MAX_REPORT_MONTHS = 120;

    /** Trạng thái công nợ hợp lệ và tên in trên file xuất. */
    private static final Map<String, String> BALANCE_LABELS = Map.of(
            "NOT_BILLED", "Chưa lập hóa đơn",
            "UNPAID", "Chưa nộp",
            "PARTIAL", "Nộp một phần",
            "PAID", "Đã nộp đủ");

    private final ApartmentRepository apartmentRepository;
    private final FeeInvoiceRepository feeInvoiceRepository;
    private final ReceiptRepository receiptRepository;
    private final ReceiptItemRepository receiptItemRepository;
    private final DonationCampaignRepository donationCampaignRepository;

    public ReportService(
            ApartmentRepository apartmentRepository,
            FeeInvoiceRepository feeInvoiceRepository,
            ReceiptRepository receiptRepository,
            ReceiptItemRepository receiptItemRepository,
            DonationCampaignRepository donationCampaignRepository
    ) {
        this.apartmentRepository = apartmentRepository;
        this.feeInvoiceRepository = feeInvoiceRepository;
        this.receiptRepository = receiptRepository;
        this.receiptItemRepository = receiptItemRepository;
        this.donationCampaignRepository = donationCampaignRepository;
    }

    @Transactional(readOnly = true)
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
        LocalDate effectiveAsOf = asOf != null ? asOf : LocalDate.now(ReceiptService.VN_ZONE);
        LocalDateTime asOfEndUtc = ReceiptService.toUtcEndOfDay(effectiveAsOf);

        Set<Long> matchingApartmentIds = filterApartments(floor, apartmentType).stream()
                .map(a -> a.id)
                .collect(Collectors.toSet());

        Map<String, BucketAccumulator> buckets = new LinkedHashMap<>();
        YearMonth cursor = fromPeriod;
        while (!cursor.isAfter(toPeriod)) {
            buckets.computeIfAbsent(toBucketKey(cursor, effectiveGroupBy), k -> new BucketAccumulator());
            cursor = cursor.plusMonths(1);
        }

        List<FeeInvoice> invoices = feeInvoiceRepository.findByPeriodBetween(
                        fromPeriod.atDay(1), toPeriod.atDay(1)).stream()
                .filter(inv -> matchingApartmentIds.contains(inv.apartmentId))
                .toList();

        Map<Long, String> invoiceBucketMap = new LinkedHashMap<>();
        for (FeeInvoice inv : invoices) {
            String key = toBucketKey(YearMonth.from(inv.period), effectiveGroupBy);
            BucketAccumulator acc = buckets.computeIfAbsent(key, k -> new BucketAccumulator());
            acc.billed = acc.billed.add(inv.amount);
            invoiceBucketMap.put(inv.id, key);
        }

        if (!invoiceBucketMap.isEmpty()) {
            List<ReceiptItem> allocatedItems = receiptItemRepository.findInvoiceItemsUpTo(
                    new ArrayList<>(invoiceBucketMap.keySet()), asOfEndUtc);
            for (ReceiptItem item : allocatedItems) {
                String bucketKey = invoiceBucketMap.get(item.invoiceId);
                if (bucketKey != null) {
                    BucketAccumulator acc = buckets.get(bucketKey);
                    if (acc != null) {
                        acc.allocatedToInvoices = acc.allocatedToInvoices.add(item.amount);
                    }
                }
            }
        }

        LocalDateTime fromDtUtc = ReceiptService.toUtcStartOfDay(fromPeriod.atDay(1));
        List<Receipt> receipts = receiptRepository.findByPaymentDateBetween(fromDtUtc, asOfEndUtc).stream()
                .filter(r -> matchingApartmentIds.contains(r.apartmentId))
                .toList();
        if (!receipts.isEmpty()) {
            Map<Long, Receipt> receiptMap = receipts.stream().collect(Collectors.toMap(r -> r.id, r -> r));
            List<ReceiptItem> items = receiptItemRepository.findByReceiptIdIn(new ArrayList<>(receiptMap.keySet()));
            for (ReceiptItem item : items) {
                Receipt r = receiptMap.get(item.receiptId);
                YearMonth paidIn = YearMonth.from(ReceiptService.toVnOffsetDateTime(r.paymentDate));
                if (paidIn.isAfter(toPeriod)) {
                    // Một quý có thể kéo dài quá toPeriod; tiền thu sau toPeriod không thuộc khoảng báo cáo.
                    continue;
                }
                String key = toBucketKey(paidIn, effectiveGroupBy);
                BucketAccumulator acc = buckets.get(key);
                if (acc == null) {
                    continue;
                }
                switch (item.sourceKind) {
                    case "INVOICE" -> acc.cashFees = acc.cashFees.add(item.amount);
                    case "UTILITY" -> acc.cashUtilities = acc.cashUtilities.add(item.amount);
                    case "DONATION" -> acc.cashDonations = acc.cashDonations.add(item.amount);
                    default -> { }
                }
            }
        }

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

    @Transactional(readOnly = true)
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
        if (normalizedStatus != null && !BALANCE_LABELS.containsKey(normalizedStatus)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STATUS",
                    "status phải là một trong: NOT_BILLED, UNPAID, PARTIAL, PAID");
        }
        LocalDate effectiveAsOf = asOf != null ? asOf : LocalDate.now(ReceiptService.VN_ZONE);
        LocalDateTime asOfEndUtc = ReceiptService.toUtcEndOfDay(effectiveAsOf);

        List<Apartment> apartments = filterApartments(floor, apartmentType).stream()
                .sorted(Comparator.comparing(a -> a.code))
                .toList();

        List<FeeInvoice> periodInvoices = feeInvoiceRepository.findByPeriod(period.atDay(1));
        Map<Long, List<FeeInvoice>> invoicesByApt = periodInvoices.stream()
                .collect(Collectors.groupingBy(inv -> inv.apartmentId));

        Map<Long, BigDecimal> paidByInvoiceId = Map.of();
        if (!periodInvoices.isEmpty()) {
            List<Long> invoiceIds = periodInvoices.stream().map(inv -> inv.id).toList();
            paidByInvoiceId = receiptItemRepository.findInvoiceItemsUpTo(invoiceIds, asOfEndUtc).stream()
                    .collect(Collectors.groupingBy(
                            ri -> ri.invoiceId,
                            Collectors.reducing(BigDecimal.ZERO, ri -> ri.amount, BigDecimal::add)
                    ));
        }

        List<BalanceRowDto> allRows = new ArrayList<>();
        BigDecimal totalBilled = BigDecimal.ZERO;
        BigDecimal totalPaid = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;

        for (Apartment apt : apartments) {
            List<FeeInvoice> aptInvoices = invoicesByApt.getOrDefault(apt.id, List.of());
            BigDecimal billed = aptInvoices.stream().map(i -> i.amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal paid = BigDecimal.ZERO;
            for (FeeInvoice inv : aptInvoices) {
                paid = paid.add(paidByInvoiceId.getOrDefault(inv.id, BigDecimal.ZERO));
            }
            BigDecimal outstanding = billed.subtract(paid);

            String rowStatus;
            if (aptInvoices.isEmpty()) {
                rowStatus = "NOT_BILLED";
            } else if (paid.compareTo(BigDecimal.ZERO) == 0) {
                rowStatus = "UNPAID";
            } else if (outstanding.compareTo(BigDecimal.ZERO) > 0) {
                rowStatus = "PARTIAL";
            } else {
                rowStatus = "PAID";
            }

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

    @Transactional(readOnly = true)
    public DonationReportResponse getDonationsReport(Long campaignId, String audience) {
        String effectiveAudience = (audience == null || audience.isBlank())
                ? "internal"
                : audience.trim().toLowerCase(Locale.ROOT);
        if (!"internal".equals(effectiveAudience) && !"bulletin".equals(effectiveAudience)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AUDIENCE", "audience phải là internal hoặc bulletin");
        }

        DonationCampaign campaign = donationCampaignRepository.findById(campaignId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND",
                        "Không tìm thấy đợt đóng góp ID: " + campaignId));

        List<ReceiptItem> items = receiptItemRepository.findByCampaignIdOrderByIdAsc(campaignId);
        List<Long> receiptIds = items.stream().map(i -> i.receiptId).distinct().toList();
        Map<Long, Receipt> receiptMap = receiptIds.isEmpty()
                ? Map.of()
                : receiptRepository.findAllById(receiptIds).stream().collect(Collectors.toMap(r -> r.id, r -> r));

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
                    ReceiptService.toVnOffsetDateTime(r.paymentDate),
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

    public byte[] exportCollections(CollectionReportResponse report, String format) {
        List<String> headers = List.of("Kỳ", "Phải thu", "Đã phân bổ", "Còn nợ", "Tỷ lệ thu (%)", "Thu phí", "Thu hộ", "Đóng góp", "Tổng thực thu");
        List<List<String>> rows = new ArrayList<>();
        rows.add(headers);
        for (CollectionBucketDto r : report.rows()) {
            rows.add(List.of(
                    r.bucket(),
                    r.billed().toPlainString(),
                    r.allocatedToInvoices().toPlainString(),
                    r.outstanding().toPlainString(),
                    r.collectionPercent() == null ? "" : r.collectionPercent().toPlainString(),
                    r.cashFees().toPlainString(),
                    r.cashUtilities().toPlainString(),
                    r.cashDonations().toPlainString(),
                    r.cashTotal().toPlainString()
            ));
        }
        return exportTable("Báo cáo thu tiền " + report.fromPeriod() + " đến " + report.toPeriod()
                + " (chốt " + report.asOf() + ")", "Collections", rows, format);
    }

    public byte[] exportBalances(ApartmentBalanceReportResponse report, String format) {
        List<String> headers = List.of("Căn hộ", "Tầng", "Loại", "Phải thu", "Đã nộp", "Còn nợ", "Trạng thái");
        List<List<String>> rows = new ArrayList<>();
        rows.add(headers);
        for (BalanceRowDto r : report.rows().items()) {
            rows.add(List.of(
                    r.apartmentCode(),
                    String.valueOf(r.floor()),
                    r.apartmentType(),
                    r.billed().toPlainString(),
                    r.paidAmount().toPlainString(),
                    r.outstanding().toPlainString(),
                    BALANCE_LABELS.get(r.status())
            ));
        }
        rows.add(List.of("Tổng cộng", "", "",
                report.totalBilled().toPlainString(),
                report.totalPaid().toPlainString(),
                report.totalOutstanding().toPlainString(),
                ""));
        return exportTable("Công nợ căn hộ kỳ " + report.period() + " (chốt " + report.asOf() + ")",
                "Balances", rows, format);
    }

    public byte[] exportDonations(DonationReportResponse report, String format) {
        List<String> headers = List.of("Căn hộ", "Người nộp", "Ngày nộp", "Số tiền");
        List<List<String>> rows = new ArrayList<>();
        rows.add(headers);
        for (DonorRowDto r : report.entries()) {
            rows.add(List.of(
                    r.apartmentCode(),
                    r.payerName(),
                    r.paymentDate().toString(),
                    r.amount().toPlainString()
            ));
        }
        rows.add(List.of("Tổng cộng", "", "", report.totalAmount().toPlainString()));
        return exportTable("Đóng góp: " + report.campaignName(), "Donations", rows, format);
    }

    private byte[] exportTable(String title, String sheetName, List<List<String>> rows, String format) {
        if ("xlsx".equalsIgnoreCase(format)) {
            return ExportUtils.toXlsx(sheetName, rows);
        }
        return ExportUtils.toPdfTable(title, rows);
    }

    private List<Apartment> filterApartments(Short floor, String apartmentType) {
        return apartmentRepository.findAll().stream()
                .filter(a -> floor == null || Objects.equals(a.floor, floor))
                .filter(a -> apartmentType == null || apartmentType.isBlank() || Objects.equals(a.apartmentType, apartmentType))
                .toList();
    }

    private String toBucketKey(YearMonth ym, String groupBy) {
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
