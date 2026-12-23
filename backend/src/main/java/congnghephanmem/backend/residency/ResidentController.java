package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentResponse;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentSearchRequest;
import congnghephanmem.backend.residency.dto.ResidentDtos.ResidentSummaryResponse;
import congnghephanmem.backend.residency.dto.ResidentDtos.UpdateResidentRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** API hồ sơ cư dân. */
@RestController
@RequestMapping("/api/v1")
public class ResidentController {
    private final ResidentService service;

    public ResidentController(ResidentService service) {
        this.service = service;
    }

    @GetMapping("/residents")
    public PageResponse<ResidentSummaryResponse> listResidents(
            @Valid @ModelAttribute ResidentSearchRequest query) {
        return service.listResidents(query);
    }

    @GetMapping("/residents/{id}")
    public ResidentResponse getResident(@PathVariable long id) {
        return service.getResident(id);
    }

    @PatchMapping("/residents/{id}")
    public ResidentResponse updateResident(
            @PathVariable long id, @Valid @RequestBody UpdateResidentRequest input) {
        return service.updateResident(id, input);
    }
}
