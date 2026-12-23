package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.RepresentativeHistory;

import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RepresentativeHistoryRepository
        extends JpaRepository<RepresentativeHistory, Long> {

    List<RepresentativeHistory> findByCccdAndEndDateIsNull(String cccd);

    Optional<RepresentativeHistory> findByActiveApartmentId(Long apartmentId);

    List<RepresentativeHistory> findByApartmentIdOrderByEffectiveDateDesc(Long apartmentId);

    @Query(
            """
            from RepresentativeHistory r where r.apartmentId=:apartment and r.effectiveDate<=:day
            and (r.endDate is null or r.endDate>:day)
            """)
    Optional<RepresentativeHistory> at(long apartment, LocalDate day);

    @Query(
            """
            from RepresentativeHistory r where r.apartmentId=:apartment and
            (:day is null or (r.effectiveDate<=:day and (r.endDate is null or r.endDate>:day)))
            """)
    Page<RepresentativeHistory> history(long apartment, LocalDate day, Pageable page);

    @Query("""
            from RepresentativeHistory r where r.apartmentId in :apartments and r.effectiveDate<=:day
            and (r.endDate is null or r.endDate>:day)
            """)
    List<RepresentativeHistory> atAll(Collection<Long> apartments, LocalDate day);
}
