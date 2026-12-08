package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ResidencyEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidencyEventRepository extends JpaRepository<ResidencyEvent, Long> {

    List<ResidencyEvent> findByResidentIdOrderByFromDateDesc(Long residentId);
}
