package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ReceiptItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReceiptItemRepository extends JpaRepository<ReceiptItem, Long> {

    List<ReceiptItem> findByReceiptIdOrderByIdAsc(Long receiptId);
}
