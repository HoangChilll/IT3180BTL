package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

@Entity
@Table(name = "fee_invoice_lines")
@DynamicInsert
public class FeeInvoiceLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "invoice_id", nullable = false)
    public Long invoiceId;

    @Column(name = "rate_id", nullable = false)
    public Long rateId;

    @Column(name = "description", nullable = false, length = 255)
    public String description;

    @Column(name = "quantity", nullable = false, precision = 10, scale = 2)
    public BigDecimal quantity;

    @Column(name = "unit_price", nullable = false, precision = 15, scale = 2)
    public BigDecimal unitPrice;

    @Column(name = "unit_label", nullable = false, length = 20)
    public String unitLabel;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "amount", precision = 15, scale = 0, insertable = false, updatable = false)
    public BigDecimal amount;
}
