package congnghephanmem.backend.collection;

import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptLineDto;
import congnghephanmem.backend.collection.dto.ReceiptDtos.ReceiptResponse;
import congnghephanmem.backend.common.export.PdfExporter;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Bản in phiếu thu (C05). */
final class ReceiptPdf {
    private static final DateTimeFormatter PRINT_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private ReceiptPdf() {}

    static byte[] render(ReceiptResponse receipt) {
        NumberFormat money = NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN"));
        List<String> lines = new ArrayList<>();
        lines.add("Số phiếu: " + receipt.receiptNo());
        lines.add("Căn hộ: " + receipt.apartmentCode());
        lines.add("Người nộp: " + receipt.payerName());
        lines.add("Hình thức: " + ("CASH".equals(receipt.paymentMethod()) ? "Tiền mặt" : "Chuyển khoản"));
        lines.add("Thời gian: " + receipt.paymentDate().format(PRINT_TIME));
        lines.add("Thu ngân: " + receipt.cashierName());
        lines.add("------------------------------------------------------------");
        for (ReceiptLineDto item : receipt.items()) {
            lines.add(item.description() + ": " + money.format(item.amount()) + " đ");
        }
        lines.add("------------------------------------------------------------");
        lines.add("Tổng cộng: " + money.format(receipt.totalAmount()) + " đ");
        if (receipt.note() != null && !receipt.note().isBlank()) {
            lines.add("Ghi chú: " + receipt.note());
        }
        return PdfExporter.toPdf("PHIẾU THU BLUEMOON", lines);
    }
}
