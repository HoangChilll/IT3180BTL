package congnghephanmem.backend.collection;

import static org.assertj.core.api.Assertions.assertThat;

import congnghephanmem.backend.collection.dto.ReceiptDtos.CreateReceiptRequest;
import congnghephanmem.backend.collection.dto.ReceiptDtos.PaymentLineInput;
import congnghephanmem.backend.support.ApiIntegrationSupport;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nhiều quầy cùng lập phiếu trên MySQL thật. Mỗi luồng cần một giao dịch riêng, nên lớp này không chạy trong giao dịch
 * tự hoàn tác như các test tích hợp khác mà tự dọn dữ liệu sau khi chạy.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class ConcurrentReceiptTests extends ApiIntegrationSupport {
    private static final int COUNTERS = 8;
    private static final int RECEIPTS = 80;

    @Autowired private ReceiptService receipts;

    @AfterEach
    void cleanUp() {
        db.update("DELETE FROM receipt_items");
        db.update("DELETE FROM receipts");
        db.update("DELETE FROM receipt_sequences");
        db.update("DELETE FROM fee_invoices");
        db.update("DELETE FROM apartments WHERE code LIKE 'DT%'");
        db.update("DELETE FROM users WHERE username = 'tq.dongthoi'");
        db.update("DELETE FROM roles WHERE code = 'CASHIER'");
    }

    @Test
    void countersIssueReceiptsAtTheSameTimeWithoutDeadlock() throws Exception {
        db.update("INSERT INTO roles(code, name) VALUES ('CASHIER', 'Thủ quỹ')");
        db.update("""
                INSERT INTO users(username, password_hash, full_name, role_code, status)
                VALUES ('tq.dongthoi', '!DISABLED!', 'Thủ quỹ thử', 'CASHIER', 'ACTIVE')
                """);
        long cashierId = db.queryForObject("SELECT id FROM users WHERE username = 'tq.dongthoi'", Long.class);

        List<Callable<String>> jobs = new ArrayList<>();
        for (int i = 0; i < RECEIPTS; i++) {
            CreateReceiptRequest request = invoiceOfNewApartment("DT%03d".formatted(i), cashierId);
            jobs.add(() -> receipts.createReceipt(UUID.randomUUID().toString(), request, cashierId)
                    .receipt().receiptNo());
        }

        List<String> numbers = new ArrayList<>();
        try (ExecutorService counters = Executors.newFixedThreadPool(COUNTERS)) {
            for (Future<String> result : counters.invokeAll(jobs)) numbers.add(result.get());
        }

        assertThat(numbers).hasSize(RECEIPTS).doesNotHaveDuplicates();
        assertThat(db.queryForObject("SELECT SUM(amount - paid_amount) FROM fee_invoices", BigDecimal.class))
                .isEqualByComparingTo("0");
    }

    private CreateReceiptRequest invoiceOfNewApartment(String code, long cashierId) {
        db.update("""
                INSERT INTO apartments(code, floor, area, apartment_type, status)
                VALUES (?, 5, 75.50, '2PN', 'OCCUPIED')
                """, code);
        long apartmentId = db.queryForObject("SELECT id FROM apartments WHERE code = ?", Long.class, code);
        db.update("""
                INSERT INTO fee_invoices(apartment_id, period, fee_type, title, area_snapshot, amount, generated_by)
                VALUES (?, '2026-12-01', 'MANAGEMENT', 'Phí quản lý tháng 12/2026', 75.50, 100000, ?)
                """, apartmentId, cashierId);
        long invoiceId = db.queryForObject("SELECT id FROM fee_invoices WHERE apartment_id = ?", Long.class, apartmentId);
        return new CreateReceiptRequest(apartmentId, "Người nộp " + code, "CASH",
                List.of(new PaymentLineInput("INVOICE", invoiceId, new BigDecimal("100000"))), false, null);
    }
}
