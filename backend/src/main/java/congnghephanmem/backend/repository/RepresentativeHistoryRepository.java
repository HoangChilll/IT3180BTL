package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.RepresentativeHistory;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepresentativeHistoryRepository extends JpaRepository<RepresentativeHistory, Long> {

    Optional<RepresentativeHistory> findByActiveApartmentId(Long apartmentId);

    List<RepresentativeHistory> findByApartmentIdOrderByEffectiveDateDesc(Long apartmentId);
}
