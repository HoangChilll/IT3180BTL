package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

@Entity
@Table(name = "household_books")
@DynamicInsert
public class HouseholdBook {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "book_no", nullable = false, length = 40)
    public String bookNo;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "issued_on", nullable = false)
    public LocalDate issuedOn;

    @Column(name = "closed_on")
    public LocalDate closedOn;

    @Column(name = "source_book_id")
    public Long sourceBookId;

    @Column(name = "created_by", nullable = false)
    public Long createdBy;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "active_apartment_id", insertable = false, updatable = false)
    public Long activeApartmentId;
}
