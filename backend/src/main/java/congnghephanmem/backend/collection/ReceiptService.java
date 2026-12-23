package congnghephanmem.backend.collection;

import congnghephanmem.backend.collection.dto.ReceiptDtos.CreateReceiptRequest;
import congnghephanmem.backend.collection.dto.ReceiptDtos.PaymentLineInput;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptLineDto;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptResponse;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptSummaryDto;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.entity.DonationCampaign;
import congnghephanmem.backend.entity.FeeInvoice;
import congnghephanmem.backend.entity.Receipt;
import congnghephanmem.backend.entity.ReceiptItem;
import congnghephanmem.backend.entity.ReceiptSequence;
import congnghephanmem.backend.entity.UtilityBill;
import congnghephanmem.backend.enums.UtilityType;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.DonationCampaignRepository;
import congnghephanmem.backend.repository.FeeInvoiceRepository;
import congnghephanmem.backend.repository.ReceiptItemRepository;
import congnghephanmem.backend.repository.ReceiptRepository;
import congnghephanmem.backend.repository.ReceiptSequenceRepository;
import congnghephanmem.backend.repository.UserRepository;
import congnghephanmem.backend.repository.UtilityBillRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.function.Supplier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/** Lập và tra cứu phiếu thu (C02–C05). */
@Service
public class ReceiptService {
    private final ApartmentRepository apartments;
    private final FeeInvoiceRepository feeInvoices;
    private final UtilityBillRepository utilityBills;
    private final DonationCampaignRepository campaigns;
    private final ReceiptRepository receipts;
    private final ReceiptItemRepository receiptItems;
    private final ReceiptSequenceRepository sequences;
    private final UserRepository users;
    private final TransactionTemplate transactionTemplate;

    public ReceiptService(
            ApartmentRepository apartments,
            FeeInvoiceRepository feeInvoices,
            UtilityBillRepository utilityBills,
            DonationCampaignRepository campaigns,
            ReceiptRepository receipts,
            ReceiptItemRepository receiptItems,
            ReceiptSequenceRepository sequences,
            UserRepository users,
            TransactionTemplate transactionTemplate) {
        this.apartments = apartments;
        this.feeInvoices = feeInvoices;
        this.utilityBills = utilityBills;
        this.campaigns = campaigns;
        this.receipts = receipts;
        this.receiptItems = receiptItems;
        this.sequences = sequences;
        this.users = users;
        this.transactionTemplate = transactionTemplate;
    }

    /** {@code created} là {@code false} khi trả lại phiếu đã lập trước đó. */
    public record CreateReceiptResult(ReceiptResponse receipt, boolean created) {}

    /**
     * C02: lập phiếu thu. Gửi lại cùng {@code idempotencyKey} thì trả phiếu đã lập, không thu lần hai.
     *
     * <p>Hai yêu cầu cùng khóa chạy song song: yêu cầu đến sau có thể gặp lỗi trùng khóa hoặc "thu quá số nợ" vì yêu cầu
     * trước vừa thu xong. Khi đó thử lại một lần để đọc được phiếu đã lập.
     */
    public CreateReceiptResult createReceipt(
            String idempotencyKey,
            CreateReceiptRequest request,
            Long cashierId
    ) {
        var cashier = users.findById(cashierId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CASHIER_NOT_FOUND",
                        "Không tìm thấy cán bộ thu tiền có id " + cashierId));
        String cashierName = cashier.fullName;
        Supplier<CreateReceiptResult> attempt = () -> transactionTemplate.execute(
                s -> createReceiptTx(idempotencyKey, request, cashierId, cashierName));
        try {
            return attempt.get();
        } catch (DataIntegrityViolationException e) {
            return attempt.get();
        } catch (ApiException e) {
            if (!"OVERPAYMENT".equals(e.getCode())) {
                throw e;
            }
            return attempt.get();
        }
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
        LocalDateTime fromDt = fromDate == null ? null : VnTime.startOfDayUtc(fromDate);
        LocalDateTime toDt = toDate == null ? null : VnTime.endOfDayUtc(toDate);

        Page<ReceiptSummaryDto> page = receipts
                .searchReceipts(apartmentId, normalizedReceiptNo, cashierId, fromDt, toDt, pageable)
                .map(r -> new ReceiptSummaryDto(
                        r.id,
                        r.receiptNo,
                        r.apartmentId,
                        r.apartmentCodeSnapshot,
                        r.payerName,
                        r.paymentMethod,
                        VnTime.fromUtc(r.paymentDate),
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
        Receipt receipt = receipts.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECEIPT_NOT_FOUND",
                        "Không tìm thấy phiếu thu ID: " + id));
        List<ReceiptItem> items = receiptItems.findByReceiptIdOrderByIdAsc(receipt.id);
        return toReceiptResponse(receipt, items);
    }

    @Transactional(readOnly = true)
    public byte[] generateReceiptPdf(Long id) {
        return ReceiptPdf.render(getReceipt(id));
    }

    private CreateReceiptResult createReceiptTx(
            String idempotencyKey,
            CreateReceiptRequest request,
            Long cashierId,
            String cashierName
    ) {
        ReceiptValidator.checkIdempotencyKey(idempotencyKey);
        ReceiptValidator.checkRequest(request);

        var existingOpt = receipts.findByRequestKey(idempotencyKey);
        if (existingOpt.isPresent()) {
            Receipt existing = existingOpt.get();
            List<ReceiptItem> existingItems = receiptItems.findByReceiptIdOrderByIdAsc(existing.id);
            if (!matchesPayload(existing, existingItems, request)) {
                throw new ApiException(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT",
                        "Idempotency-Key đã được sử dụng cho nội dung khác");
            }
            return new CreateReceiptResult(toReceiptResponse(existing, existingItems), false);
        }

        Apartment apartment = apartments.findById(request.apartmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "APARTMENT_NOT_FOUND",
                        "Không tìm thấy căn hộ ID: " + request.apartmentId()));

        List<PaymentLineInput> sortedItems = request.items().stream()
                .sorted(Comparator.comparing(PaymentLineInput::sourceKind)
                        .thenComparing(PaymentLineInput::sourceId))
                .toList();

        List<ReceiptItem> pendingItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (PaymentLineInput line : sortedItems) {
            ReceiptItem item = collect(apartment.id, line);
            pendingItems.add(item);
            totalAmount = totalAmount.add(line.amount());
        }

        // Cắt về giây như giá trị DB lưu (MySQL làm tròn phần lẻ giây, có thể đẩy sang ngày hoặc tháng sau),
        // và lấy tháng của số phiếu từ chính thời điểm thu để hai giá trị luôn khớp nhau.
        LocalDateTime paidAtUtc = VnTime.nowUtc();
        Receipt receipt = new Receipt();
        receipt.receiptNo = nextReceiptNo(YearMonth.from(VnTime.fromUtc(paidAtUtc)));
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

        Receipt savedReceipt = receipts.save(receipt);

        for (ReceiptItem item : pendingItems) {
            item.receiptId = savedReceipt.id;
        }
        List<ReceiptItem> savedItems = receiptItems.saveAll(pendingItems);
        return new CreateReceiptResult(toReceiptResponse(savedReceipt, savedItems), true);
    }

    /** Ghi nhận một dòng thu: khóa khoản nợ hoặc đợt đóng góp, kiểm tra rồi cộng số đã nộp. */
    private ReceiptItem collect(Long apartmentId, PaymentLineInput line) {
        ReceiptItem item = new ReceiptItem();
        item.apartmentId = apartmentId;
        item.sourceKind = line.sourceKind();
        item.amount = line.amount();
        switch (line.sourceKind()) {
            case "INVOICE" -> payInvoice(item, line);
            case "UTILITY" -> payUtilityBill(item, line);
            case "DONATION" -> donate(item, line);
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SOURCE_KIND",
                    "sourceKind không hợp lệ: " + line.sourceKind());
        }
        return item;
    }

    private void payInvoice(ReceiptItem item, PaymentLineInput line) {
        FeeInvoice inv = feeInvoices.findLockedById(line.sourceId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "INVOICE_NOT_FOUND",
                        "Không tìm thấy hóa đơn ID: " + line.sourceId()));
        if (!Objects.equals(inv.apartmentId, item.apartmentId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "APARTMENT_MISMATCH",
                    "Hóa đơn không thuộc căn hộ đã chọn");
        }
        BigDecimal remaining = inv.amount.subtract(inv.paidAmount);
        if (line.amount().compareTo(remaining) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "OVERPAYMENT",
                    "Số tiền thu vượt quá số còn nợ của hóa đơn " + inv.id);
        }
        inv.paidAmount = inv.paidAmount.add(line.amount());
        feeInvoices.save(inv);

        item.invoiceId = inv.id;
        item.description = inv.title;
        item.period = inv.period;
    }

    private void payUtilityBill(ReceiptItem item, PaymentLineInput line) {
        UtilityBill bill = utilityBills.findLockedById(line.sourceId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "UTILITY_BILL_NOT_FOUND",
                        "Không tìm thấy hóa đơn thu hộ ID: " + line.sourceId()));
        if (!Objects.equals(bill.apartmentId, item.apartmentId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "APARTMENT_MISMATCH",
                    "Hóa đơn thu hộ không thuộc căn hộ đã chọn");
        }
        BigDecimal remaining = bill.amount.subtract(bill.paidAmount);
        if (line.amount().compareTo(remaining) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "OVERPAYMENT",
                    "Số tiền thu vượt quá số còn nợ của hóa đơn thu hộ " + bill.id);
        }
        bill.paidAmount = bill.paidAmount.add(line.amount());
        utilityBills.save(bill);

        item.utilityBillId = bill.id;
        item.description = UtilityType.valueOf(bill.utilityType).describe(bill.provider);
        item.period = bill.period;
        item.provider = bill.provider;
    }

    private void donate(ReceiptItem item, PaymentLineInput line) {
        DonationCampaign campaign = campaigns.findLockedById(line.sourceId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND",
                        "Không tìm thấy đợt đóng góp ID: " + line.sourceId()));
        if (!"ACTIVE".equals(campaign.status)) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_CLOSED",
                    "Đợt đóng góp đã đóng, không thể tiếp nhận khoản thu");
        }
        LocalDate today = VnTime.today();
        if (today.isBefore(campaign.startDate) || today.isAfter(campaign.endDate)) {
            throw new ApiException(HttpStatus.CONFLICT, "CAMPAIGN_NOT_IN_PERIOD",
                    "Hôm nay nằm ngoài thời gian của đợt đóng góp (" + campaign.startDate
                            + " đến " + campaign.endDate + ")");
        }
        item.campaignId = campaign.id;
        item.description = campaign.name;
    }

    private String nextReceiptNo(YearMonth ym) {
        LocalDate periodDate = ym.atDay(1);
        sequences.insertIfAbsent(periodDate);
        ReceiptSequence seq = sequences.findLockedByPeriod(periodDate)
                .orElseThrow(() -> new IllegalStateException("Không thể khóa sequence phiếu thu kỳ " + ym));
        if (seq.lastValue >= 9999) {
            throw new ApiException(HttpStatus.CONFLICT, "RECEIPT_SEQUENCE_EXHAUSTED",
                    "Đã đạt giới hạn 9999 phiếu thu trong tháng " + ym);
        }
        seq.lastValue = (short) (seq.lastValue + 1);
        sequences.save(seq);
        return String.format("PT-%04d%02d-%04d", ym.getYear(), ym.getMonthValue(), seq.lastValue);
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
                VnTime.fromUtc(r.paymentDate),
                r.cashierId,
                r.cashierNameSnapshot,
                r.totalAmount,
                r.note,
                Boolean.TRUE.equals(r.allowPublicDisclosure),
                itemDtos
        );
    }
}
