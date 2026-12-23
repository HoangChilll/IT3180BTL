package congnghephanmem.backend.exception;

import congnghephanmem.backend.dto.response.ErrorResponse;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.sql.SQLException;

@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        HttpHeaders responseHeaders = new HttpHeaders();
        responseHeaders.putAll(headers);
        responseHeaders.setContentType(MediaType.APPLICATION_JSON);
        return super.handleExceptionInternal(ex,
                new ErrorResponse(code(status), message(ex, status), status.value()), responseHeaders, status, request);
    }

    /** Mã lỗi ổn định cho frontend rẽ nhánh: 400 là INVALID_REQUEST, còn lại là tên trạng thái HTTP. */
    private static String code(HttpStatusCode status) {
        if (status.value() == HttpStatus.BAD_REQUEST.value()) return "INVALID_REQUEST";
        HttpStatus httpStatus = HttpStatus.resolve(status.value());
        return httpStatus == null ? "REQUEST_FAILED" : httpStatus.name();
    }

    private String message(Exception ex, HttpStatusCode status) {
        if (ex instanceof MethodArgumentNotValidException validation
                && validation.getBindingResult().getFieldError() != null) {
            return ErrorLabels.invalid(validation.getBindingResult().getFieldError().getField());
        }
        if (ex instanceof MethodArgumentTypeMismatchException mismatch) {
            return ErrorLabels.invalid(mismatch.getName());
        }
        if (ex instanceof HttpMessageNotReadableException) return "Nội dung gửi lên không hợp lệ";
        if (ex instanceof ResponseStatusException failure && failure.getReason() != null) {
            return failure.getReason();
        }
        HttpStatus httpStatus = HttpStatus.resolve(status.value());
        return httpStatus == null ? "Request failed" : httpStatus.getReasonPhrase();
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> business(ApiException ex) {
        return error(ex.getStatus(), ex.getCode(), ex.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> constraint(DataIntegrityViolationException ex) {
        if (ex.getMostSpecificCause() instanceof SQLException sql && sql.getErrorCode() == 1062) {
            return error(HttpStatus.CONFLICT, "DUPLICATE_RECORD", "Dữ liệu đã tồn tại");
        }
        return error(HttpStatus.BAD_REQUEST, "CONSTRAINT_VIOLATION", "Dữ liệu vi phạm ràng buộc của hệ thống");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> unexpected(Exception ex) {
        logger.error("Unexpected API error", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Lỗi máy chủ, vui lòng thử lại sau");
    }

    private ResponseEntity<ErrorResponse> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON)
                .body(new ErrorResponse(code, message, status.value()));
    }
}
