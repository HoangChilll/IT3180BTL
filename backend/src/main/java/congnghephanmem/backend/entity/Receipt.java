package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "receipts")
@DynamicInsert
public class Receipt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "receipt_no", nullable = false, length = 40)
    public String receiptNo;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "request_key", nullable = false, length = 36)
    public String requestKey;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "apartment_code_snapshot", nullable = false, length = 20)
    public String apartmentCodeSnapshot;

    @Column(name = "payer_name", nullable = false, length = 100)
    public String payerName;

    @Column(name = "payment_method", nullable = false, length = 16)
    public String paymentMethod;

    @Column(name = "payment_date", nullable = false)
    public LocalDateTime paymentDate;

    @Column(name = "total_amount", nullable = false, precision = 15, scale = 0)
    public BigDecimal totalAmount;

    @Column(name = "cashier_id", nullable = false)
    public Long cashierId;

    @Column(name = "cashier_name_snapshot", nullable = false, length = 100)
    public String cashierNameSnapshot;

    @Column(name = "note", length = 255)
    public String note;

    @Column(name = "allow_public_disclosure", nullable = false)
    public Boolean allowPublicDisclosure;
}
