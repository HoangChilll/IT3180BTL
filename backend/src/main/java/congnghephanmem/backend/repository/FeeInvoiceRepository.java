package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.FeeInvoice;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FeeInvoiceRepository extends JpaRepository<FeeInvoice, Long> {

    Optional<FeeInvoice> findByApartmentIdAndPeriodAndFeeType(Long apartmentId, LocalDate period, String feeType);

    List<FeeInvoice> findByApartmentIdAndPeriod(Long apartmentId, LocalDate period);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM FeeInvoice f WHERE f.id = :id")
    Optional<FeeInvoice> findLockedById(@Param("id") Long id);

    @Query("SELECT f FROM FeeInvoice f WHERE f.apartmentId = :apartmentId AND f.period <= :throughPeriod AND f.amount > f.paidAmount ORDER BY f.period ASC, f.id ASC")
    List<FeeInvoice> findUnpaidByApartmentUpToPeriod(@Param("apartmentId") Long apartmentId, @Param("throughPeriod") LocalDate throughPeriod);

    List<FeeInvoice> findByPeriodBetween(LocalDate fromPeriod, LocalDate toPeriod);

    List<FeeInvoice> findByPeriod(LocalDate period);
}
