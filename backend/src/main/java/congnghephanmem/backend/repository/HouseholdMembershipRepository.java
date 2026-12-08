package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.HouseholdMembership;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HouseholdMembershipRepository extends JpaRepository<HouseholdMembership, Long> {

    Optional<HouseholdMembership> findByActiveResidentId(Long residentId);

    List<HouseholdMembership> findByHouseholdBookIdAndToDateIsNull(Long householdBookId);
}
