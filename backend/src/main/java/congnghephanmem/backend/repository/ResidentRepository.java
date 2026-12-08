package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Resident;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidentRepository extends JpaRepository<Resident, Long> {

    Optional<Resident> findByCccd(String cccd);

    List<Resident> findByApartmentId(Long apartmentId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("from Resident e where e.id=:id")
    Optional<Resident> lockById(long id);
}
