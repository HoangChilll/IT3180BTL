package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ResidencyEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidencyEventRepository extends JpaRepository<ResidencyEvent, Long>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<ResidencyEvent> {

    List<ResidencyEvent> findByResidentIdOrderByFromDateDesc(Long residentId);

    List<ResidencyEvent> findByResidentIdInAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
            java.util.Collection<Long> residents,java.time.LocalDate day);
}
