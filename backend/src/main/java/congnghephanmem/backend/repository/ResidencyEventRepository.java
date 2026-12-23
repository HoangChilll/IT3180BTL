package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ResidencyEvent;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResidencyEventRepository
        extends JpaRepository<ResidencyEvent, Long>,
                org.springframework.data.jpa.repository.JpaSpecificationExecutor<ResidencyEvent> {

    List<ResidencyEvent> findByResidentIdOrderByFromDateDesc(Long residentId);

    List<ResidencyEvent> findByResidentIdInAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
            java.util.Collection<Long> residents, java.time.LocalDate day);

    java.util.Optional<ResidencyEvent>
            findFirstByResidentIdAndEventTypeAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
                    Long residentId, String eventType, java.time.LocalDate day);
}
