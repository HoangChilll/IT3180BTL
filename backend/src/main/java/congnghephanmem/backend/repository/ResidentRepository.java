package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Resident;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ResidentRepository extends JpaRepository<Resident, Long> {

    Optional<Resident> findByCccd(String cccd);

    List<Resident> findByApartmentId(Long apartmentId);

    @Lock(
            LockModeType.PESSIMISTIC_WRITE)
    @Query("from Resident e where e.id=:id")
    Optional<Resident> lockById(long id);

    String STATUS =
            """
(case when m.toDate<=:day then 'MOVED_OUT'
      when e.id is not null then e.eventType
      when m.id is null then r.residencyStatus
      when r.residencyStatus='TEMPORARY' and not exists
          (select t.id from ResidencyEvent t where t.residentId=r.id and t.eventType='TEMPORARY')
          then 'TEMPORARY'
      else 'PERMANENT' end)
""";
    String SNAPSHOT_FROM =
            """
from Resident r
left join HouseholdMembership m on m.residentId=r.id and m.fromDate=(
    select max(h.fromDate) from HouseholdMembership h where h.residentId=r.id and h.fromDate<=:day)
left join HouseholdBook b on b.id=m.householdBookId
join Apartment a on a.id=coalesce(b.apartmentId,r.apartmentId)
left join ResidencyEvent e on e.id=(
    select ev.id from ResidencyEvent ev where ev.residentId=r.id and ev.apartmentId=a.id
    and ev.eventType in ('TEMPORARY','ABSENT') and ev.fromDate<=:day
    and (ev.toDate is null or ev.toDate>=:day)
    and not exists (select mv.id from ResidencyEvent mv where mv.residentId=r.id and mv.eventType='MOVE'
                    and mv.apartmentId=ev.apartmentId and mv.fromDate>=ev.fromDate and mv.fromDate<=:day)
    order by ev.fromDate desc,ev.id desc limit 1)
where (m.id is not null or (cast(r.createdAt as LocalDate)<=:day and not exists
    (select first.id from HouseholdMembership first where first.residentId=r.id)))
and (:id is null or r.id=:id) and (:q is null or locate(lower(:q),lower(r.fullName))>0 or locate(:q,r.cccd)>0)
and (:apartment is null or a.id=:apartment)
and (:book is null or (m.householdBookId=:book and (m.toDate is null or m.toDate>:day)))
and (:status is null or :status=
"""
                    + STATUS
                    + ")";

    @Query(
            value =
                    """
select new congnghephanmem.backend.repository.ResidentSnapshot(r,a.id,a.code,
  case when m.toDate is null or m.toDate>:day then b.id else null end,coalesce(m.relationship,r.relationship),
"""
                            + STATUS
                            + ") "
                            + SNAPSHOT_FROM,
            countQuery = "select count(r) " + SNAPSHOT_FROM)
    Page<ResidentSnapshot> snapshots(
            LocalDate day,
            Long id,
            String q,
            Long apartment,
            Long book,
            String status,
            Pageable pageable);

    /** Căn hộ, sổ hộ và tình trạng cư trú của một cư dân vào ngày {@code day}. */
    default Optional<ResidentSnapshot> snapshotOf(long id, LocalDate day) {
        return snapshots(day, id, null, null, null, null, Pageable.unpaged()).stream().findFirst();
    }
}
