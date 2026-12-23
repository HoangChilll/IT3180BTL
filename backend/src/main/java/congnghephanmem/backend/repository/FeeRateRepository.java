package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.FeeRate;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeeRateRepository extends JpaRepository<FeeRate, Long> {

    Optional<FeeRate> findFirstByCategoryAndEffectiveDateLessThanEqualOrderByEffectiveDateDesc(String category, LocalDate date);

    boolean existsByCategoryAndEffectiveDate(String category, LocalDate effectiveDate);
}
