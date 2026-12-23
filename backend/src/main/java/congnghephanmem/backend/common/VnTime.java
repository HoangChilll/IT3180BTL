package congnghephanmem.backend.common;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

/**
 * Quy ước thời gian chung: cột datetime trong DB lưu giờ UTC, API trả ISODateTime theo giờ Việt Nam (+07:00) và
 * "hôm nay" tính theo giờ Việt Nam, không phụ thuộc múi giờ của máy chạy backend.
 */
public final class VnTime {
    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private VnTime() {}

    /** Ngày hôm nay theo giờ Việt Nam. */
    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    /** Thời điểm hiện tại để ghi vào cột datetime (UTC), cắt về giây như giá trị DB lưu. */
    public static LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.SECONDS);
    }

    /** Đổi giá trị UTC đọc từ DB sang giờ Việt Nam có offset để trả ra API. */
    public static OffsetDateTime fromUtc(LocalDateTime utc) {
        return utc == null ? null : utc.atOffset(ZoneOffset.UTC).atZoneSameInstant(ZONE).toOffsetDateTime();
    }

    /** Giây đầu tiên của một ngày Việt Nam, tính theo UTC. */
    public static LocalDateTime startOfDayUtc(LocalDate day) {
        return day.atStartOfDay(ZONE).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime();
    }

    /**
     * Giây cuối cùng của một ngày Việt Nam, tính theo UTC. Cột datetime lưu đến giây; nếu để phần lẻ .999999999 thì
     * MySQL làm tròn sang ngày hôm sau.
     */
    public static LocalDateTime endOfDayUtc(LocalDate day) {
        return startOfDayUtc(day.plusDays(1)).minusSeconds(1);
    }
}
