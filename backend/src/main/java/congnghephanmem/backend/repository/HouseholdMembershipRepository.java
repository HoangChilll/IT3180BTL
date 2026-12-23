package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.HouseholdMembership;

import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HouseholdMembershipRepository extends JpaRepository<HouseholdMembership, Long> {

    Optional<HouseholdMembership> findByActiveResidentId(Long residentId);

    List<HouseholdMembership> findByHouseholdBookIdAndToDateIsNull(Long householdBookId);

    @Query(
            """
select count(m) from HouseholdMembership m join HouseholdBook b on b.id=m.householdBookId
where b.apartmentId=:apartment and m.fromDate<=:day and (m.toDate is null or m.toDate>:day)
""")
    long countAt(long apartment, LocalDate day);

    @Query(
            """
select m.id,m.residentId,r.fullName,m.relationship,m.fromDate,m.toDate from HouseholdMembership m
join Resident r on r.id=m.residentId where m.householdBookId=:book and m.fromDate<=:day
and (m.toDate is null or m.toDate>:day) order by m.id
""")
    List<congnghephanmem.backend.dto.response.MemberResponse> membersAt(long book, LocalDate day);

    boolean existsByHouseholdBookIdAndFromDateBefore(Long book, LocalDate day);

    boolean existsByHouseholdBookIdAndToDateAfter(Long book, LocalDate day);

    boolean existsByHouseholdBookIdAndToDateIsNull(Long book);

    boolean existsByResidentIdAndToDateAfter(Long resident, LocalDate day);

    @Query("""
            select count(m)>0 from HouseholdMembership m join HouseholdBook b on b.id=m.householdBookId
            where b.apartmentId=:apartment and m.toDate is null
            """)
    boolean hasActiveMember(long apartment);

    /** Số người đang ở của từng căn; căn không có người thì không có dòng. */
    @Query("""
            select b.apartmentId as apartmentId, count(m) as total
            from HouseholdMembership m join HouseholdBook b on b.id=m.householdBookId
            where b.apartmentId in :apartments and m.fromDate<=:day and (m.toDate is null or m.toDate>:day)
            group by b.apartmentId
            """)
    List<OccupantCount> countAtAll(Collection<Long> apartments, LocalDate day);

    interface OccupantCount {
        Long getApartmentId();

        Long getTotal();
    }
}
