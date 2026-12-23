package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.error.InvalidRequestException;
import congnghephanmem.backend.common.export.FileDownload;
import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.CreateResidencyEventRequest;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.EndResidencyEventRequest;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.ResidencyEventResponse;
import congnghephanmem.backend.residency.dto.ResidencyEventDtos.ResidencyEventSearchRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** API biến động cư trú và phiếu khai báo. */
@RestController
@RequestMapping("/api/v1")
public class ResidencyEventController {
    private final ResidencyEventService service;

    public ResidencyEventController(ResidencyEventService service) {
        this.service = service;
    }

    @PostMapping("/residents/{id}/residency-events")
    @ResponseStatus(HttpStatus.CREATED)
    public ResidencyEventResponse recordEvent(
            @PathVariable long id, @Valid @RequestBody CreateResidencyEventRequest input) {
        return service.recordEvent(id, input);
    }

    @GetMapping("/residency-events")
    public PageResponse<ResidencyEventResponse> listEvents(
            @Valid @ModelAttribute ResidencyEventSearchRequest query,
            @RequestParam(required = false) LocalDate fromDate,
            @RequestParam(required = false) LocalDate toDate) {
        return service.listEvents(query, fromDate, toDate);
    }

    @PatchMapping("/residency-events/{id}")
    public ResidencyEventResponse endEvent(
            @PathVariable long id, @Valid @RequestBody EndResidencyEventRequest input) {
        return service.endEvent(id, input);
    }

    @GetMapping("/residency-events/{id}/declaration")
    public ResponseEntity<byte[]> printDeclaration(
            @PathVariable long id, @RequestParam(defaultValue = "pdf") String format) {
        if (!"pdf".equalsIgnoreCase(format)) throw new InvalidRequestException("format");
        return FileDownload.of("declaration-" + id + ".pdf", MediaType.APPLICATION_PDF_VALUE, service.printDeclaration(id));
    }
}
