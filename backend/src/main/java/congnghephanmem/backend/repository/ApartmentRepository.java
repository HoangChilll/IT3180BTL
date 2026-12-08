package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Apartment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApartmentRepository extends JpaRepository<Apartment, Long>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Apartment> {

    Optional<Apartment> findByCode(String code);

    List<Apartment> findByFloorOrderByCodeAsc(Short floor);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("from Apartment e where e.id=:id")
    Optional<Apartment> lockById(long id);
}
