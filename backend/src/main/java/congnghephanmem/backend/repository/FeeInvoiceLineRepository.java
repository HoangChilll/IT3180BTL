package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.FeeInvoiceLine;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeeInvoiceLineRepository extends JpaRepository<FeeInvoiceLine, Long> {

    List<FeeInvoiceLine> findByInvoiceIdOrderByIdAsc(Long invoiceId);
}
