package congnghephanmem.backend.repository;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.domain.*;
import java.time.LocalDate;

import congnghephanmem.backend.entity.HouseholdMembership;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HouseholdMembershipRepository extends JpaRepository<HouseholdMembership, Long> {

    Optional<HouseholdMembership> findByActiveResidentId(Long residentId);

    List<HouseholdMembership> findByHouseholdBookIdAndToDateIsNull(Long householdBookId);

    @Query("""
            select count(m) from HouseholdMembership m join HouseholdBook b on b.id=m.householdBookId
            where b.apartmentId=:apartment and m.fromDate<=:day and (m.toDate is null or m.toDate>:day)
            """)
    long countAt(long apartment, LocalDate day);

    @Query("""
            select m.id,m.residentId,r.fullName,m.relationship,m.fromDate,m.toDate from HouseholdMembership m
            join Resident r on r.id=m.residentId where m.householdBookId=:book and m.fromDate<=:day
            and (m.toDate is null or m.toDate>:day) order by m.id
            """)
    List<congnghephanmem.backend.dto.ResidencyViews.MemberRow> membersAt(long book, LocalDate day);

    boolean existsByHouseholdBookIdAndFromDateBefore(Long book,LocalDate day);
    boolean existsByHouseholdBookIdAndToDateAfter(Long book,LocalDate day);
    boolean existsByHouseholdBookIdAndToDateIsNull(Long book);

    boolean existsByResidentIdAndToDateAfter(Long resident,LocalDate day);
}
