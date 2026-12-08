package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.DonationCampaign;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationCampaignRepository extends JpaRepository<DonationCampaign, Long> {

    List<DonationCampaign> findByStatusOrderByStartDateDesc(String status);
}
