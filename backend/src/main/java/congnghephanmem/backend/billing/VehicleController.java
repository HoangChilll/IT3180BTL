package congnghephanmem.backend.billing;

import congnghephanmem.backend.billing.dto.BillingDtos.CreateVehicle;
import congnghephanmem.backend.billing.dto.BillingDtos.UpdateVehicle;
import congnghephanmem.backend.billing.dto.BillingDtos.VehicleDetail;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.Paging;
import congnghephanmem.backend.enums.VehicleStatus;
import congnghephanmem.backend.enums.VehicleType;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API xe gửi hầm. */
@RestController
@RequestMapping("/api/v1")
public class VehicleController {
    private final VehicleService service;

    public VehicleController(VehicleService service) {
        this.service = service;
    }

    /** V2-B01 */
    @GetMapping("/vehicles")
    public PageResponse<VehicleDetail> listVehicles(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) String licensePlate,
            @RequestParam(required = false) VehicleType vehicleType,
            @RequestParam(required = false) VehicleStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listVehicles(apartmentId, licensePlate, vehicleType, status,
                Paging.of(page, size));
    }

    /** V2-B02 */
    @PostMapping("/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public VehicleDetail createVehicle(@RequestBody CreateVehicle body) {
        return service.createVehicle(body);
    }

    /** V2-B03 */
    @GetMapping("/vehicles/{id}")
    public VehicleDetail getVehicle(@PathVariable long id) {
        return service.getVehicle(id);
    }

    /** V2-B04 */
    @PatchMapping("/vehicles/{id}")
    public VehicleDetail updateVehicle(@PathVariable long id, @RequestBody UpdateVehicle body) {
        return service.updateVehicle(id, body);
    }
}
