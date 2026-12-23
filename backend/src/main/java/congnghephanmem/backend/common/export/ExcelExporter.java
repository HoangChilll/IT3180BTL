package congnghephanmem.backend.common.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.function.Consumer;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;

/** Tạo file Excel (.xlsx) bằng Apache POI. */
public final class ExcelExporter {
    public static final String MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private ExcelExporter() {}

    /** File một trang tính. Dòng đầu là tên cột; giá trị số được ghi thành ô số để tính toán được. */
    public static byte[] toXlsx(String sheetName, List<List<Object>> rows) {
        return build(workbook -> {
            Sheet sheet = workbook.createSheet(sheetName);
            for (List<Object> row : rows) {
                appendRow(sheet, row.toArray());
            }
        });
    }

    /** Dành cho file nhiều trang tính hoặc nhiều dòng: dữ liệu được ghi dần, không giữ hết trong bộ nhớ. */
    public static byte[] build(Consumer<Workbook> content) {
        try (var workbook = new SXSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            content.accept(workbook);
            for (Sheet sheet : workbook) {
                sheet.createFreezePane(0, 1);
                sheet.setDefaultColumnWidth(18);
            }
            workbook.write(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Không tạo được file Excel", e);
        }
    }

    /** Ghi một dòng vào cuối trang tính; giá trị {@code null} để ô trống. */
    public static void appendRow(Sheet sheet, Object... values) {
        var row = sheet.createRow(sheet.getLastRowNum() + 1);
        for (int i = 0; i < values.length; i++) {
            if (values[i] instanceof Number number) {
                row.createCell(i).setCellValue(number.doubleValue());
            } else if (values[i] != null) {
                row.createCell(i).setCellValue(values[i].toString());
            }
        }
    }
}
