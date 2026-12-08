package congnghephanmem.backend.repository;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.domain.*;
import java.time.LocalDate;

import congnghephanmem.backend.entity.RepresentativeHistory;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepresentativeHistoryRepository extends JpaRepository<RepresentativeHistory, Long> {

    Optional<RepresentativeHistory> findByActiveApartmentId(Long apartmentId);

    List<RepresentativeHistory> findByApartmentIdOrderByEffectiveDateDesc(Long apartmentId);

    @Query("""
            from RepresentativeHistory r where r.apartmentId=:apartment and r.effectiveDate<=:day
            and (r.endDate is null or r.endDate>:day)
            """)
    Optional<RepresentativeHistory> at(long apartment,LocalDate day);

    @Query("""
            from RepresentativeHistory r where r.apartmentId=:apartment and
            (:day is null or (r.effectiveDate<=:day and (r.endDate is null or r.endDate>:day)))
            """)
    Page<RepresentativeHistory> history(long apartment,LocalDate day,Pageable page);
}
