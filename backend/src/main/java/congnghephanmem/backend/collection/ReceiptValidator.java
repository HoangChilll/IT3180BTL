package congnghephanmem.backend.collection;

import congnghephanmem.backend.collection.dto.ReceiptDtos.CreateReceiptRequest;
import congnghephanmem.backend.collection.dto.ReceiptDtos.PaymentLineInput;
import congnghephanmem.backend.common.error.ApiException;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;

/** Kiểm tra yêu cầu lập phiếu thu trước khi đụng tới cơ sở dữ liệu. */
final class ReceiptValidator {
    private static final Pattern CANONICAL_UUID =
            Pattern.compile("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}");

    private ReceiptValidator() {}

    static void checkIdempotencyKey(String key) {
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

    static void checkRequest(CreateReceiptRequest req) {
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
}
