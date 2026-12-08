package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.hibernate.annotations.DynamicInsert;

@Entity
@Table(name = "fee_rates")
@DynamicInsert
public class FeeRate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "category", nullable = false, length = 12)
    public String category;

    @Column(name = "unit_price", nullable = false, precision = 15, scale = 2)
    public BigDecimal unitPrice;

    @Column(name = "effective_date", nullable = false)
    public LocalDate effectiveDate;

    @Column(name = "decision_no", nullable = false, length = 100)
    public String decisionNo;

    @Column(name = "note", length = 255)
    public String note;

    @Column(name = "updated_by", nullable = false)
    public Long updatedBy;

    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt;
}
