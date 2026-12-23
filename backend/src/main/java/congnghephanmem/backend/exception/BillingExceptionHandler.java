package congnghephanmem.backend.exception;

import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.controller.BillingController;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.PersistenceException;
import jakarta.persistence.PessimisticLockException;
import java.sql.SQLException;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
 *
 * <p>{@code BillingService} gọi thẳng {@code EntityManager}, nên lỗi khi khóa dòng hoặc {@code flush} đến đây dưới dạng
 * exception JPA/Hibernate chưa được Spring dịch; lỗi lúc commit thì đến dưới dạng {@code DataAccessException}. Cả hai
 * được phân loại theo mã lỗi MySQL trong chuỗi nguyên nhân.
 */
@RestControllerAdvice(assignableTypes = BillingController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
public class BillingExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(BillingExceptionHandler.class);

    private static final int MYSQL_DUPLICATE_KEY = 1062;
    private static final int MYSQL_CHECK_VIOLATED = 3819;
    /** Hết thời gian chờ khóa, deadlock, NOWAIT không lấy được khóa. */
    private static final Set<Integer> MYSQL_LOCK_FAILURES = Set.of(1205, 1213, 3572);

    /** Tên ràng buộc UNIQUE trong migration V1 → mã lỗi nghiệp vụ, cho trường hợp hai request trùng chạy đồng thời. */
    private static final Map<String, String[]> UNIQUE_CONSTRAINTS = Map.of(
            "uq_vehicles_plate", new String[] {"LICENSE_PLATE_EXISTS", "Biển số đã được đăng ký"},
            "uq_rates_category_date", new String[] {"RATE_ALREADY_EXISTS", "Đã có đơn giá cùng loại và ngày áp dụng"},
            "uq_utility_period", new String[] {"UTILITY_BILL_EXISTS",
                    "Căn hộ đã có hóa đơn thu hộ cùng loại và nhà cung cấp trong kỳ"});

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

    @ExceptionHandler({
            DataIntegrityViolationException.class,
            PessimisticLockingFailureException.class,
            PersistenceException.class
    })
    public ResponseEntity<Map<String, String>> persistence(Exception ex) {
        SQLException sql = sqlCause(ex);
        if (isLockFailure(ex, sql)) {
            return error(HttpStatus.CONFLICT, "CONCURRENT_UPDATE",
                    "Dữ liệu đang được xử lý ở giao dịch khác, hãy thử lại");
        }
        if (sql != null && sql.getErrorCode() == MYSQL_DUPLICATE_KEY) {
            String detail = String.valueOf(sql.getMessage());
            return UNIQUE_CONSTRAINTS.entrySet().stream()
                    .filter(e -> detail.contains(e.getKey()))
                    .findFirst()
                    .map(e -> error(HttpStatus.CONFLICT, e.getValue()[0], e.getValue()[1]))
                    .orElseGet(() -> error(HttpStatus.CONFLICT, "DUPLICATE_RECORD", "Dữ liệu đã tồn tại"));
        }
        if (ex instanceof DataIntegrityViolationException || isConstraintViolation(sql)) {
            return error(HttpStatus.BAD_REQUEST, "CONSTRAINT_VIOLATION",
                    "Dữ liệu vi phạm ràng buộc của cơ sở dữ liệu");
        }
        log.error("Unexpected persistence error in billing API", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Lỗi máy chủ khi truy cập cơ sở dữ liệu");
    }

    private static boolean isLockFailure(Throwable ex, SQLException sql) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof PessimisticLockingFailureException
                    || t instanceof PessimisticLockException
                    || t instanceof LockTimeoutException) {
                return true;
            }
        }
        return sql != null && MYSQL_LOCK_FAILURES.contains(sql.getErrorCode());
    }

    private static boolean isConstraintViolation(SQLException sql) {
        return sql != null && (sql.getErrorCode() == MYSQL_CHECK_VIOLATED
                || (sql.getSQLState() != null && sql.getSQLState().startsWith("23")));
    }

    private static SQLException sqlCause(Throwable ex) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof SQLException sql) {
                return sql;
            }
        }
        return null;
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(Map.of("code", code, "message", message));
    }
}
