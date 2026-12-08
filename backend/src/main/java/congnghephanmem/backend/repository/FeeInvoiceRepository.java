package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.FeeInvoice;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeeInvoiceRepository extends JpaRepository<FeeInvoice, Long> {

    Optional<FeeInvoice> findByApartmentIdAndPeriodAndFeeType(Long apartmentId, LocalDate period, String feeType);

    List<FeeInvoice> findByApartmentIdAndPeriod(Long apartmentId, LocalDate period);
}
