package congnghephanmem.backend.common.export;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Cách viết ngày, kỳ và số trên file xuất cho người đọc (PDF, Excel). */
public final class PrintFormat {
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter PERIOD = DateTimeFormatter.ofPattern("MM/yyyy");

    private PrintFormat() {}

    /** 24/12/2026; {@code null} giữ nguyên để ô trống. */
    public static String date(LocalDate day) {
        return day == null ? null : day.format(DATE);
    }

    /** Kỳ dạng {@code 2026-12} thành 12/2026. */
    public static String period(String yearMonth) {
        return YearMonth.parse(yearMonth).format(PERIOD);
    }

    /** 1.250.000 hoặc 96,6. */
    public static String number(BigDecimal value) {
        NumberFormat format = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
        format.setMaximumFractionDigits(2);
        return format.format(value);
    }
}
