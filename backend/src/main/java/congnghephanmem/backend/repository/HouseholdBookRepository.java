package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.HouseholdBook;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface HouseholdBookRepository extends JpaRepository<HouseholdBook, Long> {

    Optional<HouseholdBook> findByActiveApartmentId(Long apartmentId);

    Page<HouseholdBook> findByApartmentId(Long apartmentId, Pageable page);

    @Lock(
            LockModeType.PESSIMISTIC_WRITE)
    @Query("from HouseholdBook e where e.id=:id")
    Optional<HouseholdBook> lockById(long id);

    boolean existsByApartmentIdAndClosedOnAfter(Long apartmentId, LocalDate date);

    @Query(
            """
            select count(b)>0 from HouseholdBook b where b.apartmentId=:apartment and b.id<>:id
            and (b.closedOn is null or b.closedOn>:start) and (:end is null or b.issuedOn<:end)
            """)
    boolean overlaps(long apartment, long id, LocalDate start, LocalDate end);
}
