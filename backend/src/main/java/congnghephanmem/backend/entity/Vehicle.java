package congnghephanmem.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import org.hibernate.annotations.DynamicInsert;

@Entity
@Table(name = "vehicles")
@DynamicInsert
public class Vehicle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    public Long id;

    @Column(name = "apartment_id", nullable = false)
    public Long apartmentId;

    @Column(name = "vehicle_type", nullable = false, length = 10)
    public String vehicleType;

    @Column(name = "license_plate", nullable = false, length = 20)
    public String licensePlate;

    @Column(name = "brand_model", length = 100)
    public String brandModel;

    @Column(name = "owner_name", nullable = false, length = 100)
    public String ownerName;

    @Column(name = "registered_date", nullable = false)
    public LocalDate registeredDate;

    @Column(name = "end_date")
    public LocalDate endDate;

    @Column(name = "status", nullable = false, length = 10)
    public String status;
}
