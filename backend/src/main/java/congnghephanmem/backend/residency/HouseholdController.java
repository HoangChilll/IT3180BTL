package congnghephanmem.backend.residency;

import congnghephanmem.backend.common.page.PageResponse;
import congnghephanmem.backend.common.page.PaginationRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.AddMemberRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.AddMemberResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.ChangeRepresentativeRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.HouseholdBookResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.HouseholdBookSummaryResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.OpenHouseholdBookRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.RepresentativeResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.SplitHouseholdRequest;
import congnghephanmem.backend.residency.dto.HouseholdDtos.SplitHouseholdResponse;
import congnghephanmem.backend.residency.dto.HouseholdDtos.UpdateHouseholdBookRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.http.HttpStatus;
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

/** API sổ hộ, thành viên và người đại diện. */
@RestController
@RequestMapping("/api/v1")
public class HouseholdController {
    private final HouseholdService service;

    public HouseholdController(HouseholdService service) {
        this.service = service;
    }

    @GetMapping("/apartments/{id}/household-books")
    public PageResponse<HouseholdBookSummaryResponse> listBooks(
            @PathVariable long id, @Valid @ModelAttribute PaginationRequest query) {
        return service.listBooks(id, query);
    }

    @GetMapping("/household-books/{id}")
    public HouseholdBookResponse getBook(
            @PathVariable long id, @RequestParam(required = false) LocalDate asOf) {
        return service.getBook(id, asOf);
    }

    @PostMapping("/apartments/{id}/household-books")
    @ResponseStatus(HttpStatus.CREATED)
    public HouseholdBookResponse createBook(
            @PathVariable long id, @Valid @RequestBody OpenHouseholdBookRequest input) {
        return service.createBook(id, input);
    }

    @PatchMapping("/household-books/{id}")
    public HouseholdBookResponse updateBook(
            @PathVariable long id, @Valid @RequestBody UpdateHouseholdBookRequest input) {
        return service.updateBook(id, input);
    }

    @GetMapping("/apartments/{id}/representatives")
    public PageResponse<RepresentativeResponse> listRepresentatives(
            @PathVariable long id,
            @RequestParam(required = false) LocalDate asOf,
            @Valid @ModelAttribute PaginationRequest query) {
        return service.listRepresentatives(id, asOf, query);
    }

    @PostMapping("/household-books/{id}/representative-changes")
    @ResponseStatus(HttpStatus.CREATED)
    public RepresentativeResponse changeRepresentative(
            @PathVariable long id, @Valid @RequestBody ChangeRepresentativeRequest input) {
        return service.changeRepresentative(id, input);
    }

    @PostMapping("/household-books/{id}/splits")
    @ResponseStatus(HttpStatus.CREATED)
    public SplitHouseholdResponse splitBook(
            @PathVariable long id, @Valid @RequestBody SplitHouseholdRequest input) {
        return service.splitBook(id, input);
    }

    @PostMapping("/household-books/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public AddMemberResponse addMember(
            @PathVariable long id, @Valid @RequestBody AddMemberRequest input) {
        return service.addMember(id, input);
    }
}
