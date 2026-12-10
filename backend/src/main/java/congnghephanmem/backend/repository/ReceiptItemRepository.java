package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ReceiptItem;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReceiptItemRepository extends JpaRepository<ReceiptItem, Long> {

    List<ReceiptItem> findByReceiptIdOrderByIdAsc(Long receiptId);

    List<ReceiptItem> findByReceiptIdIn(List<Long> receiptIds);

    List<ReceiptItem> findByCampaignIdOrderByIdAsc(Long campaignId);

    @Query("""
            SELECT ri FROM ReceiptItem ri
            JOIN Receipt r ON r.id = ri.receiptId
            WHERE ri.sourceKind = 'INVOICE'
              AND ri.invoiceId IN :invoiceIds
              AND r.paymentDate <= :asOfUtc
            """)
    List<ReceiptItem> findInvoiceItemsUpTo(
            @Param("invoiceIds") List<Long> invoiceIds,
            @Param("asOfUtc") LocalDateTime asOfUtc
    );
}
