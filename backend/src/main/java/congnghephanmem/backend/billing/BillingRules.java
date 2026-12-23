package congnghephanmem.backend.billing;

import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.entity.Apartment;
import congnghephanmem.backend.repository.ApartmentRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.http.HttpStatus;

/** Quy tắc kiểm tra dữ liệu và lỗi dùng chung trong phân hệ phí, đóng góp và hóa đơn. */
final class BillingRules {
    private BillingRules() {}

    static Apartment requireApartment(ApartmentRepository apartments, long id) {
        return apartments.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                "APARTMENT_NOT_FOUND", "Không tìm thấy căn hộ " + id));
    }

    static <T> T required(T value, String field) {
        if (value == null) {
            throw invalid("Thiếu " + field);
        }
        return value;
    }

    static String requireText(String value, String field, int maxLength) {
        String text = optionalText(value, field, maxLength);
        if (text == null) {
            throw invalid("Thiếu " + field);
        }
        return text;
    }

    /** Cắt khoảng trắng hai đầu; chuỗi rỗng coi như {@code null}. */
    static String optionalText(String value, String field, int maxLength) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String text = value.strip();
        if (text.length() > maxLength) {
            throw invalid(field + " dài tối đa " + maxLength + " ký tự");
        }
        return text;
    }

    /** Số tiền theo đồng: số nguyên dương, tối đa 15 chữ số. */
    static BigDecimal validateMoney(BigDecimal value, String field) {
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

    static BigDecimal outstanding(BigDecimal amount, BigDecimal paid) {
        return amount.subtract(paid);
    }

    static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message);
    }

    static ApiException emptyPatch() {
        return new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_PATCH", "Cần gửi ít nhất một trường cần sửa");
    }
}
