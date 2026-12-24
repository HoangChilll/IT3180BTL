package congnghephanmem.backend.common.export;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;

/** Tạo file PDF tiếng Việt. Font Liberation Sans được nhúng Unicode; nội dung dài tự sang trang. */
public final class PdfExporter {
    private static final String FONT_REGULAR = "liberation/LiberationSans-Regular.ttf";
    private static final String FONT_BOLD = "liberation/LiberationSans-Bold.ttf";

    private PdfExporter() {}

    /** PDF gồm tiêu đề và mỗi dòng một đoạn văn. */
    public static byte[] toPdf(String title, List<String> lines) {
        return writePdf(PageSize.A4, (document, regular, bold) -> {
            document.add(title(title, bold));
            Font body = new Font(regular, 11);
            for (String line : lines) {
                document.add(new Paragraph(line == null ? "" : line, body));
            }
        });
    }

    /** PDF khổ ngang gồm tiêu đề và một bảng. Dòng đầu là tên cột, được lặp lại ở mỗi trang; ô số căn phải. */
    public static byte[] toPdfTable(String title, List<List<Object>> rows) {
        return writePdf(PageSize.A4.rotate(), (document, regular, bold) -> {
            document.add(title(title, bold));
            if (rows.isEmpty()) {
                return;
            }
            int columns = rows.getFirst().size();
            PdfPTable table = new PdfPTable(columns);
            table.setWidthPercentage(100);
            table.setHeaderRows(1);
            Font headerFont = new Font(bold, 10);
            Font cellFont = new Font(regular, 10);
            for (int r = 0; r < rows.size(); r++) {
                List<Object> row = rows.get(r);
                for (int c = 0; c < columns; c++) {
                    Object value = c < row.size() ? row.get(c) : null;
                    PdfPCell cell = new PdfPCell(new Phrase(text(value), r == 0 ? headerFont : cellFont));
                    cell.setPadding(4);
                    if (r == 0) {
                        cell.setBackgroundColor(new Color(230, 230, 230));
                    } else if (value instanceof Number) {
                        cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                    }
                    table.addCell(cell);
                }
            }
            document.add(table);
        });
    }

    @FunctionalInterface
    private interface PdfBody {
        void write(Document document, BaseFont regular, BaseFont bold) throws DocumentException;
    }

    private static byte[] writePdf(Rectangle pageSize, PdfBody body) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (Document document = new Document(pageSize, 40, 40, 40, 40)) {
            PdfWriter.getInstance(document, out);
            document.open();
            body.write(document,
                    BaseFont.createFont(FONT_REGULAR, BaseFont.IDENTITY_H, BaseFont.EMBEDDED),
                    BaseFont.createFont(FONT_BOLD, BaseFont.IDENTITY_H, BaseFont.EMBEDDED));
        } catch (IOException | DocumentException e) {
            throw new IllegalStateException("Failed to build PDF", e);
        }
        return out.toByteArray();
    }

    private static String text(Object value) {
        if (value == null) return "";
        return value instanceof BigDecimal number ? PrintFormat.number(number) : value.toString();
    }

    private static Paragraph title(String text, BaseFont bold) {
        Paragraph title = new Paragraph(text, new Font(bold, 16));
        title.setAlignment(Element.ALIGN_CENTER);
        title.setSpacingAfter(12);
        return title;
    }
}
