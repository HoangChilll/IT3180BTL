package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.residency.dto.ApartmentDtos.ApartmentResponse;
import congnghephanmem.backend.residency.dto.ApartmentDtos.ApartmentSearchRequest;
import congnghephanmem.backend.residency.dto.ApartmentDtos.ApartmentSummaryResponse;
import congnghephanmem.backend.residency.dto.ApartmentDtos.CreateApartmentRequest;
import congnghephanmem.backend.residency.dto.ApartmentDtos.UpdateApartmentRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API căn hộ. */
@RestController
@RequestMapping("/api/v1")
public class ApartmentController {
    private final ApartmentService service;

    public ApartmentController(ApartmentService service) {
        this.service = service;
    }

    @GetMapping("/apartments")
    public PageResponse<ApartmentSummaryResponse> listApartments(
            @Valid @ModelAttribute ApartmentSearchRequest query) {
        return service.listApartments(query);
    }

    @GetMapping("/apartments/{id}")
    public ApartmentResponse getApartment(@PathVariable long id) {
        return service.getApartment(id);
    }

    @PostMapping("/apartments")
    @ResponseStatus(HttpStatus.CREATED)
    public ApartmentResponse createApartment(@Valid @RequestBody CreateApartmentRequest input) {
        return service.createApartment(input);
    }

    @PatchMapping("/apartments/{id}")
    public ApartmentResponse updateApartment(
            @PathVariable long id, @Valid @RequestBody UpdateApartmentRequest input) {
        return service.updateApartment(id, input);
    }
}
