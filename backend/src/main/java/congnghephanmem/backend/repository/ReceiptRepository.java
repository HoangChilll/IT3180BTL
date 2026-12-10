package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Receipt;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReceiptRepository extends JpaRepository<Receipt, Long> {

    Optional<Receipt> findByReceiptNo(String receiptNo);

    Optional<Receipt> findByRequestKey(String requestKey);

    Page<Receipt> findByApartmentIdOrderByPaymentDateDescIdDesc(Long apartmentId, Pageable pageable);

    @Query("""
            SELECT r FROM Receipt r
            WHERE (:apartmentId IS NULL OR r.apartmentId = :apartmentId)
              AND (:receiptNo IS NULL OR r.receiptNo LIKE CONCAT('%', :receiptNo, '%'))
              AND (:cashierId IS NULL OR r.cashierId = :cashierId)
              AND (:fromDate IS NULL OR r.paymentDate >= :fromDate)
              AND (:toDate IS NULL OR r.paymentDate <= :toDate)
            ORDER BY r.paymentDate DESC, r.id DESC
            """)
    Page<Receipt> searchReceipts(
            @Param("apartmentId") Long apartmentId,
            @Param("receiptNo") String receiptNo,
            @Param("cashierId") Long cashierId,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            Pageable pageable
    );

    List<Receipt> findByPaymentDateBetween(LocalDateTime fromDate, LocalDateTime toDate);
}
