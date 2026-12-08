package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Apartment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApartmentRepository extends JpaRepository<Apartment, Long> {

    Optional<Apartment> findByCode(String code);

    List<Apartment> findByFloorOrderByCodeAsc(Short floor);
}
