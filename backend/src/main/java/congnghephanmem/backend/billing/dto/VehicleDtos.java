package congnghephanmem.backend.billing.dto;

import congnghephanmem.backend.enums.VehicleStatus;
import congnghephanmem.backend.enums.VehicleType;
import java.time.LocalDate;

/**
 * Xe gửi hầm (V2-B01–V2-B04).
 *
 * <p>{@link UpdateVehicle} là class có setter: Jackson chỉ gọi setter khi JSON có khóa đó, nên phân biệt được
 * "không gửi" với "gửi null để xóa".
 */
public final class VehicleDtos {
    private VehicleDtos() {}

    public record VehicleDetail(
            Long id,
            Long apartmentId,
            VehicleType vehicleType,
            String licensePlate,
            String ownerName,
            LocalDate registeredDate,
            String brandModel,
            LocalDate endDate,
            VehicleStatus status) {
    }

    public record CreateVehicle(
            Long apartmentId,
            VehicleType vehicleType,
            String licensePlate,
            String ownerName,
            LocalDate registeredDate,
            String brandModel) {
    }

    /** Body V2-B04. */
    public static final class UpdateVehicle {
        private String ownerName;
        private String brandModel;
        private boolean brandModelPresent;
        private VehicleStatus status;
        private LocalDate endDate;

        public void setOwnerName(String ownerName) {
            this.ownerName = ownerName;
        }

        public void setBrandModel(String brandModel) {
            this.brandModel = brandModel;
            this.brandModelPresent = true;
        }

        public void setStatus(VehicleStatus status) {
            this.status = status;
        }

        public void setEndDate(LocalDate endDate) {
            this.endDate = endDate;
        }

        public String ownerName() {
            return ownerName;
        }

        public String brandModel() {
            return brandModel;
        }

        /** {@code true} khi body có khóa {@code brandModel}, kể cả khi giá trị là {@code null}. */
        public boolean brandModelPresent() {
            return brandModelPresent;
        }

        public VehicleStatus status() {
            return status;
        }

        public LocalDate endDate() {
            return endDate;
        }
    }
}
