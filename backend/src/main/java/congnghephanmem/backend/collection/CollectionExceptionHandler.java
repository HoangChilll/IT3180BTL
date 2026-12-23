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
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("code", "BAD_REQUEST", "message", "Tham số " + ex.getName() + " không hợp lệ"));
    }

    @ExceptionHandler({
            MissingRequestHeaderException.class,
            MissingServletRequestParameterException.class,
            IllegalArgumentException.class
    })
    public ResponseEntity<Map<String, String>> handleBadRequest(Exception ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("code", "BAD_REQUEST", "message", ex.getMessage()));
    }
}
