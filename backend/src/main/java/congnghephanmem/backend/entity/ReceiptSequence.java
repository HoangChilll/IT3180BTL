package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import org.hibernate.annotations.DynamicInsert;

@Entity
@Table(name = "receipt_sequences")
@DynamicInsert
public class ReceiptSequence {
    @Id
    @Column(name = "period", nullable = false)
    public LocalDate period;

    @Column(name = "`last_value`", nullable = false)
    public Short lastValue;
}
