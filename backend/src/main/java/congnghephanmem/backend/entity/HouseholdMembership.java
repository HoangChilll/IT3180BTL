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
@Table(name = "household_memberships")
@DynamicInsert
public class HouseholdMembership {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "household_book_id", nullable = false)
    public Long householdBookId;

    @Column(name = "resident_id", nullable = false)
    public Long residentId;

    @Column(name = "relationship", nullable = false, length = 10)
    public String relationship;

    @Column(name = "from_date", nullable = false)
    public LocalDate fromDate;

    @Column(name = "to_date")
    public LocalDate toDate;

    @Column(name = "recorded_by", nullable = false)
    public Long recordedBy;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "active_resident_id", insertable = false, updatable = false)
    public Long activeResidentId;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "active_head_book_id", insertable = false, updatable = false)
    public Long activeHeadBookId;

    @Column(name="entry_status", nullable=false, length=12)
    public String entryStatus;
}
