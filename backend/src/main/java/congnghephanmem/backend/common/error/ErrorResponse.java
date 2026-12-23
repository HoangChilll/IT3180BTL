package congnghephanmem.backend.common.error;

/**
 * Lỗi theo quy ước chung của kế hoạch API: {@code code} để frontend rẽ nhánh, {@code message} để hiển thị.
 * {@code statusCode} được giữ lại cho code cũ đang đọc trường này.
 */
public record ErrorResponse(String code, String message, int statusCode) {}
