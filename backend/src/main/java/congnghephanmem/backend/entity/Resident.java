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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "residents")
@DynamicInsert
public class Resident {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "full_name", nullable = false, length = 100)
    public String fullName;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "cccd", nullable = false, length = 12)
    public String cccd;

    @Column(name = "dob", nullable = false)
    public LocalDate dob;

    @Column(name = "gender", nullable = false, length = 10)
    public String gender;

    @Column(name = "relationship", nullable = false, length = 10)
    public String relationship;

    @Column(name = "phone", length = 20)
    public String phone;

    @Column(name = "occupation", length = 100)
    public String occupation;

    @Column(name = "residency_status", nullable = false, length = 12)
    public String residencyStatus;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;
}
