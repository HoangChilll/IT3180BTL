package congnghephanmem.backend.entity;

import congnghephanmem.backend.enums.PaymentStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.generator.EventType;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "utility_bills")
@DynamicInsert
public class UtilityBill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "period", nullable = false)
    public LocalDate period;

    @Column(name = "utility_type", nullable = false, length = 12)
    public String utilityType;

    @Column(name = "provider", nullable = false, length = 100)
    public String provider;

    @Column(name = "amount", nullable = false, precision = 15, scale = 0)
    public BigDecimal amount;

    @Column(name = "paid_amount", nullable = false, precision = 15, scale = 0)
    public BigDecimal paidAmount;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status", length = 7, insertable = false, updatable = false)
    public PaymentStatus status;

    @Column(name = "note", length = 255)
    public String note;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;
}
