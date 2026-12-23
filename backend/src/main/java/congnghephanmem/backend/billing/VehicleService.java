package congnghephanmem.backend.billing;

import static congnghephanmem.backend.billing.BillingRules.emptyPatch;
import static congnghephanmem.backend.billing.BillingRules.invalid;
import static congnghephanmem.backend.billing.BillingRules.optionalText;
import static congnghephanmem.backend.billing.BillingRules.requireApartment;
import static congnghephanmem.backend.billing.BillingRules.requireText;
import static congnghephanmem.backend.billing.BillingRules.required;

import congnghephanmem.backend.billing.FilteredQuery.Where;
import congnghephanmem.backend.billing.dto.VehicleDtos.CreateVehicle;
import congnghephanmem.backend.billing.dto.VehicleDtos.UpdateVehicle;
import congnghephanmem.backend.billing.dto.VehicleDtos.VehicleDetail;
import congnghephanmem.backend.common.VnTime;
import congnghephanmem.backend.common.error.ApiException;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.entity.Vehicle;
import congnghephanmem.backend.enums.VehicleStatus;
import congnghephanmem.backend.enums.VehicleType;
import congnghephanmem.backend.repository.ApartmentRepository;
import congnghephanmem.backend.repository.VehicleRepository;
import java.time.LocalDate;
import java.util.Locale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Xe gửi hầm (V2-B01–V2-B04). */
@Service
@Transactional(readOnly = true)
public class VehicleService {
    private static final String ACTIVE = "ACTIVE";
    private static final String INACTIVE = "INACTIVE";

    private final VehicleRepository vehicles;
    private final ApartmentRepository apartments;
    private final FilteredQuery query;

    public VehicleService(VehicleRepository vehicles, ApartmentRepository apartments, FilteredQuery query) {
        this.vehicles = vehicles;
        this.apartments = apartments;
        this.query = query;
    }

    /** V2-B01: tìm xe; biển số tìm theo chuỗi con, không phân biệt hoa thường. */
    public PageResponse<VehicleDetail> listVehicles(
            Long apartmentId, String licensePlate, VehicleType vehicleType, VehicleStatus status, Pageable pageable) {
        Where where = new Where()
                .eq("x.apartmentId", "apartmentId", apartmentId)
                .contains("x.licensePlate", "licensePlate", licensePlate)
                .eq("x.vehicleType", "vehicleType", vehicleType == null ? null : vehicleType.name())
                .eq("x.status", "status", status == null ? null : status.name());
        Page<Vehicle> page = query.page(Vehicle.class, where, "x.registeredDate desc, x.id desc", pageable);
        return PageResponse.from(page.map(VehicleService::toVehicle));
    }

    /** V2-B02: đăng ký xe ở trạng thái {@code ACTIVE}. Biển số được chuẩn hóa thành chữ hoa. */
    @Transactional
    public VehicleDetail createVehicle(CreateVehicle input) {
        Long apartmentId = required(input.apartmentId(), "apartmentId");
        VehicleType vehicleType = required(input.vehicleType(), "vehicleType");
        String plate = normalizePlate(input.licensePlate());
        String ownerName = requireText(input.ownerName(), "ownerName", 100);
        LocalDate registeredDate = required(input.registeredDate(), "registeredDate");
        String brandModel = optionalText(input.brandModel(), "brandModel", 100);
        requireApartment(apartments, apartmentId);
        if (vehicles.findByLicensePlate(plate).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "LICENSE_PLATE_EXISTS",
                    "Biển số " + plate + " đã được đăng ký");
        }

        Vehicle vehicle = new Vehicle();
        vehicle.apartmentId = apartmentId;
        vehicle.vehicleType = vehicleType.name();
        vehicle.licensePlate = plate;
        vehicle.ownerName = ownerName;
        vehicle.registeredDate = registeredDate;
        vehicle.brandModel = brandModel;
        vehicle.status = ACTIVE;
        return toVehicle(vehicles.saveAndFlush(vehicle));
    }

    /** V2-B03 */
    public VehicleDetail getVehicle(long id) {
        return toVehicle(findVehicle(id));
    }

    /**
     * V2-B04: sửa chủ xe, nhãn hiệu hoặc ngừng gửi xe. Ngừng gửi cần cả {@code status=INACTIVE} và {@code endDate}.
     *
     * <p>Gửi {@code status=ACTIVE} cho xe đã ngừng là gửi lại xe: {@code registeredDate} thành ngày hôm nay và
     * {@code endDate} được xóa. Bảng {@code vehicles} chỉ lưu một khoảng gửi xe, nên giữ ngày đăng ký cũ sẽ làm các
     * tháng đã ngừng bị tính phí khi B07 lập bù những kỳ đó.
     */
    @Transactional
    public VehicleDetail updateVehicle(long id, UpdateVehicle input) {
        if (input.ownerName() == null && !input.brandModelPresent() && input.status() == null
                && input.endDate() == null) {
            throw emptyPatch();
        }
        if (input.endDate() != null && input.status() != VehicleStatus.INACTIVE) {
            throw invalid("endDate chỉ được gửi cùng status=INACTIVE");
        }
        if (input.status() == VehicleStatus.INACTIVE && input.endDate() == null) {
            throw invalid("Ngừng gửi xe cần có endDate");
        }

        Vehicle vehicle = vehicles.findLockedById(id)
                .orElseThrow(() -> vehicleNotFound(id));
        if (input.ownerName() != null) {
            vehicle.ownerName = requireText(input.ownerName(), "ownerName", 100);
        }
        if (input.brandModelPresent()) {
            vehicle.brandModel = optionalText(input.brandModel(), "brandModel", 100);
        }
        if (input.status() == VehicleStatus.INACTIVE) {
            if (input.endDate().isBefore(vehicle.registeredDate)) {
                throw invalid("endDate phải bằng hoặc sau ngày đăng ký " + vehicle.registeredDate);
            }
            vehicle.status = INACTIVE;
            vehicle.endDate = input.endDate();
        } else if (input.status() == VehicleStatus.ACTIVE && INACTIVE.equals(vehicle.status)) {
            vehicle.status = ACTIVE;
            vehicle.registeredDate = VnTime.today();
            vehicle.endDate = null;
        }
        vehicles.flush();
        return toVehicle(vehicle);
    }

    private Vehicle findVehicle(long id) {
        return vehicles.findById(id).orElseThrow(() -> vehicleNotFound(id));
    }

    private static String normalizePlate(String plate) {
        String value = requireText(plate, "licensePlate", 20);
        return value.replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }

    private static VehicleDetail toVehicle(Vehicle v) {
        return new VehicleDetail(v.id, v.apartmentId, VehicleType.valueOf(v.vehicleType), v.licensePlate, v.ownerName,
                v.registeredDate, v.brandModel, v.endDate, VehicleStatus.valueOf(v.status));
    }

    private static ApiException vehicleNotFound(long id) {
        return new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Không tìm thấy xe " + id);
    }
}
