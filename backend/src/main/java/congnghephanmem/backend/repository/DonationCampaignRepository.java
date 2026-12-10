package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.DonationCampaign;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DonationCampaignRepository extends JpaRepository<DonationCampaign, Long> {

    List<DonationCampaign> findByStatusOrderByStartDateDesc(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM DonationCampaign d WHERE d.id = :id")
    Optional<DonationCampaign> findLockedById(@Param("id") Long id);
}
