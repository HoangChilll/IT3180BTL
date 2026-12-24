package congnghephanmem.backend.collection;

import congnghephanmem.backend.common.error.ApiExceptionHandler;
import congnghephanmem.backend.report.ReportController;
import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/** Lỗi đọc tham số của các API thu tiền và báo cáo. Lỗi khác do {@link ApiExceptionHandler} xử lý chung. */
@RestControllerAdvice(basePackageClasses = {ReceiptController.class, ReportController.class})
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CollectionExceptionHandler {

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        // Không trả thông báo nội bộ của Spring (tên lớp Java) cho người dùng
        return badRequest("Tham số " + ex.getName() + " không hợp lệ");
    }

    @ExceptionHandler(MissingRequestHeaderException.class)
    public ResponseEntity<Map<String, String>> handleMissingHeader(MissingRequestHeaderException ex) {
        return badRequest("Thiếu header " + ex.getHeaderName());
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Map<String, String>> handleMissingParameter(MissingServletRequestParameterException ex) {
        return badRequest("Thiếu tham số " + ex.getParameterName());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException ex) {
        return badRequest("Yêu cầu không hợp lệ");
    }

    private static ResponseEntity<Map<String, String>> badRequest(String message) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("code", "BAD_REQUEST", "message", message));
    }
}
