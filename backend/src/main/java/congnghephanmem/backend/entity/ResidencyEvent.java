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

@Entity
@Table(name = "residency_events")
@DynamicInsert
public class ResidencyEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "resident_id", nullable = false)
    public Long residentId;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "destination_apartment_id")
    public Long destinationApartmentId;

    @Column(name = "event_type", nullable = false, length = 10)
    public String eventType;

    @Column(name = "from_date", nullable = false)
    public LocalDate fromDate;

    @Column(name = "to_date")
    public LocalDate toDate;

    @Column(name = "reason", nullable = false, length = 500)
    public String reason;

    @Column(name = "recorded_by", nullable = false)
    public Long recordedBy;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;
}
