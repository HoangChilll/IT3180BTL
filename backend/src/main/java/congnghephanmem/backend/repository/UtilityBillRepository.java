package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.UtilityBill;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UtilityBillRepository extends JpaRepository<UtilityBill, Long> {

    List<UtilityBill> findByApartmentIdAndPeriod(Long apartmentId, LocalDate period);
}
