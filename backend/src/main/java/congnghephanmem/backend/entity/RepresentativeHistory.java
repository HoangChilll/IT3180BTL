package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.generator.EventType;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "representative_history")
@DynamicInsert
public class RepresentativeHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "resident_name", nullable = false, length = 100)
    public String residentName;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "cccd", nullable = false, length = 12)
    public String cccd;

    @Column(name = "phone", nullable = false, length = 20)
    public String phone;

    @Column(name = "effective_date", nullable = false)
    public LocalDate effectiveDate;

    @Column(name = "end_date")
    public LocalDate endDate;

    @Column(name = "note", length = 255)
    public String note;

    @Column(name = "updated_by", nullable = false)
    public Long updatedBy;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "active_apartment_id", insertable = false, updatable = false)
    public Long activeApartmentId;
}
