package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.hibernate.annotations.DynamicInsert;

@Entity
@Table(name = "receipt_items")
@DynamicInsert
public class ReceiptItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "receipt_id", nullable = false)
    public Long receiptId;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "source_kind", nullable = false, length = 10)
    public String sourceKind;

    @Column(name = "invoice_id")
    public Long invoiceId;

    @Column(name = "utility_bill_id")
    public Long utilityBillId;

    @Column(name = "campaign_id")
    public Long campaignId;

    @Column(name = "description", nullable = false, length = 255)
    public String description;

    @Column(name = "period")
    public LocalDate period;

    @Column(name = "provider", length = 100)
    public String provider;

    @Column(name = "amount", nullable = false, precision = 15, scale = 0)
    public BigDecimal amount;
}
