package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ReceiptSequence;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReceiptSequenceRepository extends JpaRepository<ReceiptSequence, LocalDate> {

    List<ReceiptSequence> findByPeriodBetweenOrderByPeriodAsc(LocalDate fromPeriod, LocalDate toPeriod);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT rs FROM ReceiptSequence rs WHERE rs.period = :period")
    Optional<ReceiptSequence> findLockedByPeriod(@Param("period") LocalDate period);
}
