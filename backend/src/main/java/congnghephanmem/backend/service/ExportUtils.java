package congnghephanmem.backend.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * PDF (OpenPDF) and minimal XLSX generators for receipt printing and report exports.
 *
 * <p>PDF text uses Liberation Sans from {@code openpdf-fonts-extra}, embedded as Unicode, so Vietnamese renders
 * correctly; content flows onto as many pages as needed.
 */
public final class ExportUtils {
    private static final String FONT_REGULAR = "liberation/LiberationSans-Regular.ttf";
    private static final String FONT_BOLD = "liberation/LiberationSans-Bold.ttf";

    private ExportUtils() {}

    /** Generates a PDF with a title followed by one paragraph per line. */
    public static byte[] toPdf(String title, List<String> lines) {
        return writePdf(PageSize.A4, (document, regular, bold) -> {
            document.add(title(title, bold));
            Font body = new Font(regular, 11);
            for (String line : lines) {
                document.add(new Paragraph(line == null ? "" : line, body));
            }
        });
    }

    /**
     * Generates a landscape PDF with a title and a table. The first row is the header and repeats on every page.
     */
    public static byte[] toPdfTable(String title, List<List<String>> rows) {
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
                List<String> row = rows.get(r);
                for (int c = 0; c < columns; c++) {
                    String value = c < row.size() && row.get(c) != null ? row.get(c) : "";
                    PdfPCell cell = new PdfPCell(new Phrase(value, r == 0 ? headerFont : cellFont));
                    cell.setPadding(4);
                    if (r == 0) {
                        cell.setBackgroundColor(new Color(230, 230, 230));
                    } else if (value.matches("-?\\d+(\\.\\d+)?")) {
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

    private static byte[] writePdf(com.lowagie.text.Rectangle pageSize, PdfBody body) {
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

    private static Paragraph title(String text, BaseFont bold) {
        Paragraph title = new Paragraph(text, new Font(bold, 16));
        title.setAlignment(Element.ALIGN_CENTER);
        title.setSpacingAfter(12);
        return title;
    }

    /**
     * Generates a minimal valid .xlsx workbook with a single worksheet.
     */
    public static byte[] toXlsx(String sheetName, List<List<String>> rows) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(out, StandardCharsets.UTF_8)) {
            addZipEntry(zos, "[Content_Types].xml",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
                            + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                            + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
                            + "<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>"
                            + "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>"
                            + "</Types>");
            addZipEntry(zos, "_rels/.rels",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                            + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
                            + "</Relationships>");
            addZipEntry(zos, "xl/_rels/workbook.xml.rels",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                            + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/>"
                            + "</Relationships>");
            addZipEntry(zos, "xl/workbook.xml",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">"
                            + "<sheets><sheet name=\"" + escapeXml(sheetName) + "\" sheetId=\"1\" r:id=\"rId1\"/></sheets>"
                            + "</workbook>");
            addZipEntry(zos, "xl/worksheets/sheet1.xml", buildSheetXml(rows));
        } catch (IOException e) {
            throw new IllegalStateException("Failed to build XLSX", e);
        }
        return out.toByteArray();
    }

    private static String buildSheetXml(List<List<String>> rows) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>")
                .append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetData>");
        for (int r = 0; r < rows.size(); r++) {
            sb.append("<row r=\"").append(r + 1).append("\">");
            List<String> cols = rows.get(r);
            for (int c = 0; c < cols.size(); c++) {
                String cellRef = colName(c) + (r + 1);
                String val = cols.get(c) == null ? "" : cols.get(c);
                if (val.matches("-?\\d+(\\.\\d+)?")) {
                    sb.append("<c r=\"").append(cellRef).append("\"><v>")
                            .append(val).append("</v></c>");
                } else {
                    sb.append("<c r=\"").append(cellRef).append("\" t=\"inlineStr\"><is><t>")
                            .append(escapeXml(val)).append("</t></is></c>");
                }
            }
            sb.append("</row>");
        }
        sb.append("</sheetData></worksheet>");
        return sb.toString();
    }

    private static String colName(int index) {
        StringBuilder sb = new StringBuilder();
        int n = index;
        while (n >= 0) {
            sb.insert(0, (char) ('A' + (n % 26)));
            n = (n / 26) - 1;
        }
        return sb.toString();
    }

    private static void addZipEntry(ZipOutputStream zos, String name, String content) throws IOException {
        zos.putNextEntry(new ZipEntry(name));
        zos.write(content.getBytes(StandardCharsets.UTF_8));
        zos.closeEntry();
    }

    private static String escapeXml(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
