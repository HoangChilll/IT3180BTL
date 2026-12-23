package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Vehicle;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    Optional<Vehicle> findByLicensePlate(String licensePlate);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Vehicle v where v.id = :id")
    Optional<Vehicle> findLockedById(long id);

    /** Số xe theo căn và loại có gửi trong khoảng ngày: đăng ký trước cuối kỳ và chưa ngừng trước đầu kỳ. */
    @Query("""
            select v.apartmentId as apartmentId, v.vehicleType as vehicleType, count(v) as total from Vehicle v
            where v.registeredDate <= :periodEnd
              and ((v.endDate is null and v.status = 'ACTIVE') or v.endDate >= :periodStart)
            group by v.apartmentId, v.vehicleType
            """)
    List<ParkedCount> countParked(LocalDate periodStart, LocalDate periodEnd);

    interface ParkedCount {
        Long getApartmentId();

        String getVehicleType();

        Long getTotal();
    }
}
