package congnghephanmem.backend.repository;

import congnghephanmem.backend.entity.Vehicle;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    Optional<Vehicle> findByLicensePlate(String licensePlate);

    List<Vehicle> findByApartmentIdAndStatus(Long apartmentId, String status);
}
