package congnghephanmem.backend.service;

import congnghephanmem.backend.dto.DebtDtos.DebtLineDto;
import congnghephanmem.backend.dto.DebtDtos.DebtSummaryResponse;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.dto.ReceiptDtos.CreateReceiptRequest;
import congnghephanmem.backend.dto.ReceiptDtos.PaymentLineInput;
import congnghephanmem.backend.dto.ReceiptDtos.ReceiptLineDto;
import congnghephanmem.backend.dto.ReceiptDtos.ReceiptResponse;
import congnghephanmem.backend.dto.ReceiptDtos.ReceiptSummaryDto;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.DonationCampaign;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.Receipt;
import congnghephanmem.backend.entity.ReceiptItem;
import congnghephanmem.backend.entity.ReceiptSequence;
import congnghephanmem.backend.entity.UtilityBill;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.DonationCampaignRepository;
import congnghephanmem.backend.repository.FeeInvoiceRepository;
import congnghephanmem.backend.repository.ReceiptItemRepository;
import congnghephanmem.backend.repository.ReceiptRepository;
import congnghephanmem.backend.repository.ReceiptSequenceRepository;
import congnghephanmem.backend.repository.RepresentativeHistoryRepository;
import congnghephanmem.backend.repository.UtilityBillRepository;
import congnghephanmem.backend.repository.UserRepository;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Service implementing debt lookup, receipt creation, receipt queries, and PDF printing (C01-C05).
 */
@Service
public class ReceiptService {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Pattern CANONICAL_UUID =
            Pattern.compile("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}");
    private static final DateTimeFormatter PRINT_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final ApartmentRepository apartmentRepository;
    private final RepresentativeHistoryRepository representativeHistoryRepository;
    private final FeeInvoiceRepository feeInvoiceRepository;
    private final UtilityBillRepository utilityBillRepository;
    private final DonationCampaignRepository donationCampaignRepository;
    private final ReceiptRepository receiptRepository;
    private final ReceiptItemRepository receiptItemRepository;
    private final ReceiptSequenceRepository receiptSequenceRepository;
    private final UserRepository userRepository;
    private final TransactionTemplate transactionTemplate;

    public ReceiptService(
            ApartmentRepository apartmentRepository,
            RepresentativeHistoryRepository representativeHistoryRepository,
            FeeInvoiceRepository feeInvoiceRepository,
            UtilityBillRepository utilityBillRepository,
            DonationCampaignRepository donationCampaignRepository,
            ReceiptRepository receiptRepository,
            ReceiptItemRepository receiptItemRepository,
            ReceiptSequenceRepository receiptSequenceRepository,
            UserRepository userRepository,
            TransactionTemplate transactionTemplate
    ) {
        this.apartmentRepository = apartmentRepository;
        this.representativeHistoryRepository = representativeHistoryRepository;
        this.feeInvoiceRepository = feeInvoiceRepository;
        this.utilityBillRepository = utilityBillRepository;
        this.donationCampaignRepository = donationCampaignRepository;
        this.receiptRepository = receiptRepository;
        this.receiptItemRepository = receiptItemRepository;
        this.receiptSequenceRepository = receiptSequenceRepository;
        this.userRepository = userRepository;
        this.transactionTemplate = transactionTemplate;
    }

    public record CreateReceiptResult(ReceiptResponse receipt, boolean created) {}

    @Transactional(readOnly = true)
    public DebtSummaryResponse getDebts(String apartmentCode, YearMonth throughPeriod) {
        if (apartmentCode == null || apartmentCode.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_APARTMENT_CODE",
                    "apartmentCode không được để trống");
        }
        String normalizedCode = apartmentCode.trim();
        Apartment apartment = apartmentRepository.findByCode(normalizedCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ: " + normalizedCode));

        String representativeName = representativeHistoryRepository.findByActiveApartmentId(apartment.id)
                .map(rep -> rep.residentName)
                .orElse(null);

        LocalDate cutoff = throughPeriod.atDay(1);
        List<DebtLineDto> items = new ArrayList<>();

        for (FeeInvoice inv : feeInvoiceRepository.findUnpaidByApartmentUpToPeriod(apartment.id, cutoff)) {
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

        for (UtilityBill bill : utilityBillRepository.findUnpaidByApartmentUpToPeriod(apartment.id, cutoff)) {
            BigDecimal outstanding = bill.amount.subtract(bill.paidAmount);
            items.add(new DebtLineDto(
                    "UTILITY",
                    bill.id,
                    YearMonth.from(bill.period).toString(),
                    utilityDescription(bill),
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

    public CreateReceiptResult createReceipt(
            String idempotencyKey,
            CreateReceiptRequest request,
            Long cashierId
    ) {
        var cashier = userRepository.findById(cashierId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CASHIER_NOT_FOUND",
                        "Không tìm thấy cán bộ thu tiền có id " + cashierId));
        String cashierName = cashier.fullName;
        try {
            return runCreateReceipt(idempotencyKey, request, cashierId, cashierName);
        } catch (DataIntegrityViolationException e) {
            return runCreateReceipt(idempotencyKey, request, cashierId, cashierName);
        } catch (ApiException e) {
            if (!"OVERPAYMENT".equals(e.getCode())) {
                throw e;
            }
            return runCreateReceipt(idempotencyKey, request, cashierId, cashierName);
        }
    }

    private CreateReceiptResult runCreateReceipt(
            String idempotencyKey,
            CreateReceiptRequest request,
            Long cashierId,
            String cashierName
    ) {
        return transactionTemplate.execute(s -> createReceiptTx(idempotencyKey, request, cashierId, cashierName));
    }

    private CreateReceiptResult createReceiptTx(
            String idempotencyKey,
            CreateReceiptRequest request,
            Long cashierId,
            String cashierName
    ) {
        validateUuid(idempotencyKey);
        validateCreateRequest(request);

        var existingOpt = receiptRepository.findByRequestKey(idempotencyKey);
        if (existingOpt.isPresent()) {
            Receipt existing = existingOpt.get();
            List<ReceiptItem> existingItems = receiptItemRepository.findByReceiptIdOrderByIdAsc(existing.id);
            if (!matchesPayload(existing, existingItems, request)) {
                throw new ApiException(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT",
                        "Idempotency-Key đã được sử dụng cho nội dung khác");
            }
            return new CreateReceiptResult(toReceiptResponse(existing, existingItems), false);
        }

        Apartment apartment = apartmentRepository.findById(request.apartmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ ID: " + request.apartmentId()));

        List<PaymentLineInput> sortedItems = request.items().stream()
                .sorted(Comparator.comparing(PaymentLineInput::sourceKind)
                        .thenComparing(PaymentLineInput::sourceId))
                .toList();

        List<ReceiptItem> pendingItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (PaymentLineInput line : sortedItems) {
            ReceiptItem item = processPaymentLine(apartment.id, line);
            pendingItems.add(item);
            totalAmount = totalAmount.add(line.amount());
        }

        // Cắt về giây như giá trị DB lưu (MySQL làm tròn phần lẻ giây, có thể đẩy sang ngày hoặc tháng sau),
        // và lấy tháng của số phiếu từ chính thời điểm thu để hai giá trị luôn khớp nhau.
        LocalDateTime paidAtUtc = LocalDateTime.now(ZoneOffset.UTC).withNano(0);
        Receipt receipt = new Receipt();
        receipt.receiptNo = nextReceiptNo(YearMonth.from(toVnOffsetDateTime(paidAtUtc)));
        receipt.requestKey = idempotencyKey;
        receipt.apartmentId = apartment.id;
        receipt.apartmentCodeSnapshot = apartment.code;
        receipt.payerName = request.payerName().trim();
        receipt.paymentMethod = request.paymentMethod();
        receipt.paymentDate = paidAtUtc;
        receipt.totalAmount = totalAmount;
        receipt.cashierId = cashierId;
        receipt.cashierNameSnapshot = cashierName;
        receipt.note = request.note();
        receipt.allowPublicDisclosure = Boolean.TRUE.equals(request.allowPublicDisclosure());

        Receipt savedReceipt = receiptRepository.save(receipt);

        for (ReceiptItem item : pendingItems) {
            item.receiptId = savedReceipt.id;
        }
        List<ReceiptItem> savedItems = receiptItemRepository.saveAll(pendingItems);
        return new CreateReceiptResult(toReceiptResponse(savedReceipt, savedItems), true);
    }

    @Transactional(readOnly = true)
    public PageResponse<ReceiptSummaryDto> listReceipts(
            Long apartmentId,
            String receiptNo,
            Long cashierId,
            LocalDate fromDate,
            LocalDate toDate,
            Pageable pageable
    ) {
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE_RANGE",
                    "fromDate không được sau toDate");
        }
        String normalizedReceiptNo = (receiptNo == null || receiptNo.isBlank()) ? null : receiptNo.trim();
        LocalDateTime fromDt = fromDate == null ? null : toUtcStartOfDay(fromDate);
        LocalDateTime toDt = toDate == null ? null : toUtcEndOfDay(toDate);

        Page<ReceiptSummaryDto> page = receiptRepository
                .searchReceipts(apartmentId, normalizedReceiptNo, cashierId, fromDt, toDt, pageable)
                .map(r -> new ReceiptSummaryDto(
                        r.id,
                        r.receiptNo,
                        r.apartmentId,
                        r.apartmentCodeSnapshot,
                        r.payerName,
                        r.paymentMethod,
                        toVnOffsetDateTime(r.paymentDate),
                        r.cashierId,
                        r.cashierNameSnapshot,
                        r.totalAmount
                ));
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public ReceiptResponse getReceipt(Long id) {
        if (id == null || id <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_RECEIPT_ID",
                    "ID phiếu thu phải lớn hơn 0");
        }
        Receipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECEIPT_NOT_FOUND",
                        "Không tìm thấy phiếu thu ID: " + id));
        List<ReceiptItem> items = receiptItemRepository.findByReceiptIdOrderByIdAsc(receipt.id);
        return toReceiptResponse(receipt, items);
    }

    @Transactional(readOnly = true)
    public byte[] generateReceiptPdf(Long id) {
        ReceiptResponse receipt = getReceipt(id);
        NumberFormat money = NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN"));
        List<String> lines = new ArrayList<>();
        lines.add("Số phiếu: " + receipt.receiptNo());
        lines.add("Căn hộ: " + receipt.apartmentCode());
        lines.add("Người nộp: " + receipt.payerName());
        lines.add("Hình thức: " + ("CASH".equals(receipt.paymentMethod()) ? "Tiền mặt" : "Chuyển khoản"));
        lines.add("Thời gian: " + receipt.paymentDate().format(PRINT_TIME));
        lines.add("Thu ngân: " + receipt.cashierName());
        lines.add("------------------------------------------------------------");
        for (ReceiptLineDto item : receipt.items()) {
            lines.add(item.description() + ": " + money.format(item.amount()) + " đ");
        }
        lines.add("------------------------------------------------------------");
        lines.add("Tổng cộng: " + money.format(receipt.totalAmount()) + " đ");
        if (receipt.note() != null && !receipt.note().isBlank()) {
            lines.add("Ghi chú: " + receipt.note());
        }
        return ExportUtils.toPdf("PHIẾU THU BLUEMOON", lines);
    }

    public static LocalDateTime toUtcStartOfDay(LocalDate vnDate) {
        return vnDate.atStartOfDay(VN_ZONE).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime();
    }

    /** Giây cuối của ngày. Cột datetime lưu đến giây; để phần lẻ .999999999 thì MySQL làm tròn sang ngày hôm sau. */
    public static LocalDateTime toUtcEndOfDay(LocalDate vnDate) {
        return vnDate.plusDays(1).atStartOfDay(VN_ZONE).withZoneSameInstant(ZoneOffset.UTC)
                .toLocalDateTime().minusSeconds(1);
    }

    public static OffsetDateTime toVnOffsetDateTime(LocalDateTime utcDateTime) {
        if (utcDateTime == null) {
            return null;
        }
        return utcDateTime.atOffset(ZoneOffset.UTC)
                .withOffsetSameInstant(VN_ZONE.getRules().getOffset(utcDateTime.toInstant(ZoneOffset.UTC)));
    }

    private ReceiptItem processPaymentLine(Long apartmentId, PaymentLineInput line) {
        ReceiptItem item = new ReceiptItem();
        item.apartmentId = apartmentId;
        item.sourceKind = line.sourceKind();
        item.amount = line.amount();

        switch (line.sourceKind()) {
            case "INVOICE" -> {
                FeeInvoice inv = feeInvoiceRepository.findLockedById(line.sourceId())
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "INVOICE_NOT_FOUND",
                                "Không tìm thấy hóa đơn ID: " + line.sourceId()));
                if (!Objects.equals(inv.apartmentId, apartmentId)) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "APARTMENT_MISMATCH",
                            "Hóa đơn không thuộc căn hộ đã chọn");
                }
                BigDecimal remaining = inv.amount.subtract(inv.paidAmount);
                if (line.amount().compareTo(remaining) > 0) {
                    throw new ApiException(HttpStatus.CONFLICT, "OVERPAYMENT",
                            "Số tiền thu vượt quá số còn nợ của hóa đơn " + inv.id);
                }
                inv.paidAmount = inv.paidAmount.add(line.amount());
                feeInvoiceRepository.save(inv);

                item.invoiceId = inv.id;
                item.description = inv.title;
                item.period = inv.period;
            }
            case "UTILITY" -> {
                UtilityBill bill = utilityBillRepository.findLockedById(line.sourceId())
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "UTILITY_BILL_NOT_FOUND",
                                "Không tìm thấy hóa đơn thu hộ ID: " + line.sourceId()));
                if (!Objects.equals(bill.apartmentId, apartmentId)) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "APARTMENT_MISMATCH",
                            "Hóa đơn thu hộ không thuộc căn hộ đã chọn");
                }
                BigDecimal remaining = bill.amount.subtract(bill.paidAmount);
                if (line.amount().compareTo(remaining) > 0) {
                    throw new ApiException(HttpStatus.CONFLICT, "OVERPAYMENT",
                            "Số tiền thu vượt quá số còn nợ của hóa đơn thu hộ " + bill.id);
                }
                bill.paidAmount = bill.paidAmount.add(line.amount());
                utilityBillRepository.save(bill);

                item.utilityBillId = bill.id;
                item.description = utilityDescription(bill);
                item.period = bill.period;
                item.provider = bill.provider;
            }
            case "DONATION" -> {
                DonationCampaign campaign = donationCampaignRepository.findLockedById(line.sourceId())
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND",
                                "Không tìm thấy đợt đóng góp ID: " + line.sourceId()));
                if (!"ACTIVE".equals(campaign.status)) {
                    throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CLOSED",
                            "Đợt đóng góp đã đóng, không thể tiếp nhận khoản thu");
                }
                LocalDate today = LocalDate.now(VN_ZONE);
                if (today.isBefore(campaign.startDate) || today.isAfter(campaign.endDate)) {
                    throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_NOT_IN_PERIOD",
                            "Hôm nay nằm ngoài thời gian của đợt đóng góp (" + campaign.startDate
                                    + " đến " + campaign.endDate + ")");
                }
                item.campaignId = campaign.id;
                item.description = campaign.name;
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SOURCE_KIND",
                    "sourceKind không hợp lệ: " + line.sourceKind());
        }
        return item;
    }

    private static String utilityDescription(UtilityBill bill) {
        return UtilityType.valueOf(bill.utilityType).label() + " - " + bill.provider;
    }

    private String nextReceiptNo(YearMonth ym) {
        LocalDate periodDate = ym.atDay(1);
        receiptSequenceRepository.insertIfAbsent(periodDate);
        ReceiptSequence seq = receiptSequenceRepository.findLockedByPeriod(periodDate)
                .orElseThrow(() -> new IllegalStateException("Không thể khóa sequence phiếu thu kỳ " + ym));
        if (seq.lastValue >= 9999) {
            throw new ApiException(HttpStatus.CONFLICT, "RECEIPT_SEQUENCE_EXHAUSTED",
                    "Đã đạt giới hạn 9999 phiếu thu trong tháng " + ym);
        }
        seq.lastValue = (short) (seq.lastValue + 1);
        receiptSequenceRepository.save(seq);
        return String.format("PT-%04d%02d-%04d", ym.getYear(), ym.getMonthValue(), seq.lastValue);
    }

    private void validateUuid(String key) {
        if (key == null || key.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MISSING_IDEMPOTENCY_KEY",
                    "Thiếu header Idempotency-Key");
        }
        // Cùng dạng với CHECK chk_request_key của bảng receipts: UUID đầy đủ 36 ký tự, chữ thường.
        if (!CANONICAL_UUID.matcher(key).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IDEMPOTENCY_KEY",
                    "Idempotency-Key phải là UUID dạng xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx, chữ thường");
        }
    }

    private void validateCreateRequest(CreateReceiptRequest req) {
        if (req == null || req.apartmentId() == null || req.payerName() == null || req.payerName().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Thiếu thông tin người nộp hoặc căn hộ");
        }
        if (req.payerName().trim().length() > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Tên người nộp dài tối đa 100 ký tự");
        }
        if (req.note() != null && req.note().length() > 255) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Ghi chú dài tối đa 255 ký tự");
        }
        if (!"CASH".equals(req.paymentMethod()) && !"BANK_TRANSFER".equals(req.paymentMethod())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAYMENT_METHOD",
                    "paymentMethod phải là CASH hoặc BANK_TRANSFER");
        }
        if (req.items() == null || req.items().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_ITEMS", "Phiếu thu phải có ít nhất một dòng");
        }
        Set<String> seenKeys = new HashSet<>();
        for (PaymentLineInput line : req.items()) {
            if (line == null || line.sourceKind() == null || line.sourceId() == null
                    || line.amount() == null || line.amount().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AMOUNT", "Số tiền mỗi dòng phải lớn hơn 0");
            }
            if (line.amount().stripTrailingZeros().scale() > 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AMOUNT", "Số tiền phải là số nguyên VND");
            }
            String key = line.sourceKind() + ":" + line.sourceId();
            if (!seenKeys.add(key)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "DUPLICATE_ITEM",
                        "Trùng dòng thu: " + key);
            }
        }
    }

    private boolean matchesPayload(Receipt existing, List<ReceiptItem> existingItems, CreateReceiptRequest req) {
        boolean disclosure = Boolean.TRUE.equals(req.allowPublicDisclosure());
        if (!Objects.equals(existing.apartmentId, req.apartmentId())
                || !Objects.equals(existing.payerName, req.payerName().trim())
                || !Objects.equals(existing.paymentMethod, req.paymentMethod())
                || !Objects.equals(existing.allowPublicDisclosure, disclosure)
                || !Objects.equals(existing.note, req.note())
                || existingItems.size() != req.items().size()) {
            return false;
        }
        List<ReceiptItem> sortedExisting = existingItems.stream()
                .sorted(Comparator.comparing((ReceiptItem i) -> i.sourceKind)
                        .thenComparing(i -> Objects.requireNonNullElse(resolveSourceId(i), 0L)))
                .toList();
        List<PaymentLineInput> sortedReq = req.items().stream()
                .sorted(Comparator.comparing(PaymentLineInput::sourceKind)
                        .thenComparing(PaymentLineInput::sourceId))
                .toList();

        for (int i = 0; i < sortedExisting.size(); i++) {
            ReceiptItem ei = sortedExisting.get(i);
            PaymentLineInput ri = sortedReq.get(i);
            if (!Objects.equals(ei.sourceKind, ri.sourceKind())
                    || !Objects.equals(resolveSourceId(ei), ri.sourceId())
                    || ei.amount.compareTo(ri.amount()) != 0) {
                return false;
            }
        }
        return true;
    }

    private Long resolveSourceId(ReceiptItem i) {
        return switch (i.sourceKind) {
            case "INVOICE" -> i.invoiceId;
            case "UTILITY" -> i.utilityBillId;
            case "DONATION" -> i.campaignId;
            default -> null;
        };
    }

    private ReceiptResponse toReceiptResponse(Receipt r, List<ReceiptItem> items) {
        List<ReceiptLineDto> itemDtos = items.stream()
                .map(i -> new ReceiptLineDto(
                        i.id,
                        i.sourceKind,
                        resolveSourceId(i),
                        i.description,
                        i.period == null ? null : YearMonth.from(i.period).toString(),
                        i.provider,
                        i.amount
                ))
                .toList();

        return new ReceiptResponse(
                r.id,
                r.receiptNo,
                r.apartmentId,
                r.apartmentCodeSnapshot,
                r.payerName,
                r.paymentMethod,
                toVnOffsetDateTime(r.paymentDate),
                r.cashierId,
                r.cashierNameSnapshot,
                r.totalAmount,
                r.note,
                Boolean.TRUE.equals(r.allowPublicDisclosure),
                itemDtos
        );
    }
}
