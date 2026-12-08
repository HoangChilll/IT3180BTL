package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ReceiptSequence;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReceiptSequenceRepository extends JpaRepository<ReceiptSequence, LocalDate> {

    List<ReceiptSequence> findByPeriodBetweenOrderByPeriodAsc(LocalDate fromPeriod, LocalDate toPeriod);
}
