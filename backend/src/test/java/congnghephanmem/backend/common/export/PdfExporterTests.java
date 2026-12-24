package congnghephanmem.backend.common.export;

import static org.assertj.core.api.Assertions.assertThat;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class PdfExporterTests {

    @Test
    void tablePdfKeepsVietnameseAndSpillsOntoMorePages() throws Exception {
        List<List<Object>> rows = new ArrayList<>();
        rows.add(List.of("Căn hộ", "Người nộp", "Số tiền"));
        for (int i = 1; i <= 200; i++) {
            rows.add(List.of("P" + i, "Nguyễn Văn Đức " + i, String.valueOf(i * 1000)));
        }

        PdfReader reader = new PdfReader(PdfExporter.toPdfTable("Báo cáo đóng góp", rows));
        PdfTextExtractor text = new PdfTextExtractor(reader);
        int pages = reader.getNumberOfPages();

        assertThat(pages).isGreaterThan(1);
        assertThat(text.getTextFromPage(1)).contains("Báo cáo đóng góp", "Nguyễn Văn Đức 1");
        // Dòng tiêu đề lặp lại và dòng cuối cùng không bị mất.
        assertThat(text.getTextFromPage(pages)).contains("Người nộp", "Nguyễn Văn Đức 200");
    }

    @Test
    void tablePdfGroupsThousandsAndUsesDecimalComma() throws Exception {
        PdfReader reader = new PdfReader(PdfExporter.toPdfTable("Báo cáo", List.of(
                List.of("Phải thu", "Tỷ lệ"),
                List.of(new BigDecimal("1250000.00"), new BigDecimal("96.60")))));

        assertThat(new PdfTextExtractor(reader).getTextFromPage(1)).contains("1.250.000", "96,6");
    }

    @Test
    void linePdfKeepsVietnamese() throws Exception {
        PdfReader reader = new PdfReader(PdfExporter.toPdf("PHIẾU THU", List.of("Người nộp: Trần Thị Ánh")));

        assertThat(new PdfTextExtractor(reader).getTextFromPage(1)).contains("PHIẾU THU", "Trần Thị Ánh");
    }
}
