package congnghephanmem.backend.exception;

import congnghephanmem.backend.controller.BillingController;
import java.sql.SQLException;
import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Trả lỗi dạng {@code {code, message}} cho {@link BillingController}.
 *
 * <p>Chỉ áp dụng cho controller của nhánh hóa đơn và đứng trước các advice chung, để mã lỗi nghiệp vụ không bị một
 * handler {@code Exception.class} tổng quát nuốt thành lỗi 500.
 */
@RestControllerAdvice(assignableTypes = BillingController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
public class BillingExceptionHandler {

    private static final int MYSQL_DUPLICATE_KEY = 1062;

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, String>> api(ApiException ex) {
        return error(ex.getStatus(), ex.getCode(), ex.getMessage());
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Map<String, String>> missingParameter(MissingServletRequestParameterException ex) {
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Thiếu tham số " + ex.getParameterName());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> typeMismatch(MethodArgumentTypeMismatchException ex) {
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "Giá trị không hợp lệ cho tham số " + ex.getName() + ": " + ex.getValue());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException ex) {
        return error(HttpStatus.BAD_REQUEST, "INVALID_BODY",
                "Body JSON không hợp lệ hoặc có trường sai kiểu/giá trị enum");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> constraint(DataIntegrityViolationException ex) {
        if (ex.getMostSpecificCause() instanceof SQLException sql && sql.getErrorCode() == MYSQL_DUPLICATE_KEY) {
            return error(HttpStatus.CONFLICT, "DUPLICATE_RECORD", "Dữ liệu đã tồn tại");
        }
        return error(HttpStatus.BAD_REQUEST, "CONSTRAINT_VIOLATION", "Dữ liệu vi phạm ràng buộc của cơ sở dữ liệu");
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<Map<String, String>> lockFailure(PessimisticLockingFailureException ex) {
        return error(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "Dữ liệu đang được xử lý ở giao dịch khác, hãy thử lại");
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(Map.of("code", code, "message", message));
    }
}
