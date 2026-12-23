package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.UtilityBill;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UtilityBillRepository extends JpaRepository<UtilityBill, Long> {

    List<UtilityBill> findByApartmentIdAndPeriod(Long apartmentId, LocalDate period);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM UtilityBill u WHERE u.id = :id")
    Optional<UtilityBill> findLockedById(@Param("id") Long id);

    @Query("SELECT u FROM UtilityBill u WHERE u.apartmentId = :apartmentId AND u.period <= :throughPeriod AND u.amount > u.paidAmount ORDER BY u.period ASC, u.id ASC")
    List<UtilityBill> findUnpaidByApartmentUpToPeriod(@Param("apartmentId") Long apartmentId, @Param("throughPeriod") LocalDate throughPeriod);

    boolean existsByApartmentIdAndPeriodAndUtilityTypeAndProviderAndIdNot(
            Long apartmentId, LocalDate period, String utilityType, String provider, Long id);
}
