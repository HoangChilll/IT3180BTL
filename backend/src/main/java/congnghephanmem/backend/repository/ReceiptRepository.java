package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Receipt;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReceiptRepository extends JpaRepository<Receipt, Long> {

    Optional<Receipt> findByReceiptNo(String receiptNo);

    Optional<Receipt> findByRequestKey(String requestKey);

    Page<Receipt> findByApartmentIdOrderByPaymentDateDescIdDesc(Long apartmentId, Pageable pageable);
}
