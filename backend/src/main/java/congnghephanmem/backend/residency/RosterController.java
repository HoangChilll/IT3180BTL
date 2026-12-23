package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.error.InvalidRequestException;
import congnghephanmem.backend.common.export.ExcelExporter;
import congnghephanmem.backend.common.export.FileDownload;
import congnghephanmem.backend.residency.dto.RosterDtos.RosterSearchRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** API báo cáo nhân khẩu; {@code format} chọn json hoặc xlsx. */
@RestController
@RequestMapping("/api/v1")
public class RosterController {
    private final RosterService service;

    public RosterController(RosterService service) {
        this.service = service;
    }

    @GetMapping("/residency-reports/roster")
    public ResponseEntity<?> getRoster(
            @RequestParam(required = false) LocalDate asOf,
            @RequestParam(defaultValue = "json") String format,
            @Valid @ModelAttribute RosterSearchRequest query) {
        if ("json".equals(format)) return ResponseEntity.ok(service.getRoster(asOf, query));
        if (!"xlsx".equals(format)) throw new InvalidRequestException("format");
        String filename = "roster-" + RosterService.dayOf(asOf) + ".xlsx";
        return FileDownload.of(filename, ExcelExporter.MEDIA_TYPE, service.exportRoster(asOf, query));
    }
}
