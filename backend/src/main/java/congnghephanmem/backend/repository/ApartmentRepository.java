package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Apartment;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ApartmentRepository
        extends JpaRepository<Apartment, Long>,
                JpaSpecificationExecutor<Apartment> {

    Optional<Apartment> findByCode(String code);

    @Lock(
            LockModeType.PESSIMISTIC_WRITE)
    @Query("from Apartment e where e.id=:id")
    Optional<Apartment> lockById(long id);

    /** Khóa mọi căn hộ theo thứ tự id khi lập hóa đơn cả tòa nhà. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Apartment a order by a.id")
    List<Apartment> lockAllOrderById();
}
