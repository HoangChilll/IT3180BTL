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

@Entity
@Table(name = "apartments")
@DynamicInsert
public class Apartment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "code", nullable = false, length = 20)
    public String code;

    @Column(name = "floor", nullable = false)
    public Short floor;

    @Column(name = "area", nullable = false, precision = 7, scale = 2)
    public BigDecimal area;

    @Column(name = "apartment_type", nullable = false, length = 16)
    public String apartmentType;

    @Column(name = "status", nullable = false, length = 12)
    public String status;

    @Column(name = "notes", length = 500)
    public String notes;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;
}
