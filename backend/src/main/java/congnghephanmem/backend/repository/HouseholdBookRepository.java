package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.HouseholdBook;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HouseholdBookRepository extends JpaRepository<HouseholdBook, Long> {

    Optional<HouseholdBook> findByBookNo(String bookNo);

    Optional<HouseholdBook> findByActiveApartmentId(Long apartmentId);
}
