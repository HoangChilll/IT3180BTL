package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.ResidencyEvent;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface ResidencyEventRepository
        extends JpaRepository<ResidencyEvent, Long>,
                org.springframework.data.jpa.repository.JpaSpecificationExecutor<ResidencyEvent> {

    List<ResidencyEvent> findByResidentIdOrderByFromDateDesc(Long residentId);

    List<ResidencyEvent> findByResidentIdInAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
            java.util.Collection<Long> residents, java.time.LocalDate day);

    java.util.Optional<ResidencyEvent>
            findFirstByResidentIdAndEventTypeAndFromDateLessThanEqualOrderByFromDateDescIdDesc(
                    Long residentId, String eventType, java.time.LocalDate day);

    /** Bỏ qua đợt tạm vắng mà cư dân đã chuyển khỏi căn sau đó, giống cách tính tình trạng cư trú. */
    @Query("""
            select count(e)>0 from ResidencyEvent e
            where e.residentId=:resident and e.apartmentId=:apartment and e.eventType='ABSENT' and e.id<>:self
            and (e.toDate is null or e.toDate>=:start) and (:end is null or e.fromDate<=:end)
            and not exists (select mv.id from ResidencyEvent mv where mv.residentId=e.residentId
                and mv.eventType='MOVE' and mv.apartmentId=e.apartmentId
                and mv.fromDate>=e.fromDate and mv.fromDate<=:start)
            """)
    boolean overlapsAbsence(long resident, long apartment, LocalDate start, LocalDate end, long self);
}
