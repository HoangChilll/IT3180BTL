package congnghephanmem.backend.repository;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.domain.*;
import java.time.LocalDate;

import congnghephanmem.backend.entity.HouseholdBook;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HouseholdBookRepository extends JpaRepository<HouseholdBook, Long> {

    Optional<HouseholdBook> findByBookNo(String bookNo);

    Optional<HouseholdBook> findByActiveApartmentId(Long apartmentId);

    Page<HouseholdBook> findByApartmentId(Long apartmentId, Pageable page);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("from HouseholdBook e where e.id=:id")
    Optional<HouseholdBook> lockById(long id);

    boolean existsByApartmentIdAndClosedOnAfter(Long apartmentId,LocalDate date);
}
