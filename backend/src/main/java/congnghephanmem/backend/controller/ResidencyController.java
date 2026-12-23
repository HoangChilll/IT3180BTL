package congnghephanmem.backend.controller;

import congnghephanmem.backend.common.page.PaginationRequest;
import congnghephanmem.backend.dto.ApiPage;
import congnghephanmem.backend.dto.request.*;
import congnghephanmem.backend.dto.response.*;
import congnghephanmem.backend.service.ResidencyService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1")
public class ResidencyController {
    private final ResidencyService service;

    public ResidencyController(ResidencyService service) {
        this.service = service;
    }

    @GetMapping("/apartments")
    public ApiPage<ApartmentSummaryResponse> apartments(
            @Valid @ModelAttribute ApartmentSearchRequest query) {
        return service.apartments(query);
    }

    @GetMapping("/apartments/{id}")
    public ApartmentResponse apartment(@PathVariable long id) {
        return service.apartment(id);
    }

    @PostMapping("/apartments")
    @ResponseStatus(HttpStatus.CREATED)
    public ApartmentResponse createApartment(@Valid @RequestBody CreateApartmentRequest input) {
        return service.createApartment(input);
    }

    @PatchMapping("/apartments/{id}")
    public ApartmentResponse editApartment(
            @PathVariable long id, @Valid @RequestBody UpdateApartmentRequest input) {
        return service.editApartment(id, input);
    }

    @GetMapping("/apartments/{id}/household-books")
    public ApiPage<HouseholdBookSummaryResponse> books(
            @PathVariable long id, @Valid @ModelAttribute PaginationRequest query) {
        return service.books(id, query);
    }

    @GetMapping("/household-books/{id}")
    public HouseholdBookResponse book(
            @PathVariable long id, @RequestParam(required = false) LocalDate asOf) {
        return service.book(id, asOf);
    }

    @PostMapping("/apartments/{id}/household-books")
    @ResponseStatus(HttpStatus.CREATED)
    public HouseholdBookResponse createBook(
            @PathVariable long id, @Valid @RequestBody OpenHouseholdBookRequest input) {
        return service.createBook(id, input);
    }

    @PatchMapping("/household-books/{id}")
    public HouseholdBookResponse editBook(
            @PathVariable long id, @Valid @RequestBody UpdateHouseholdBookRequest input) {
        return service.editBook(id, input);
    }

    @GetMapping("/apartments/{id}/representatives")
    public ApiPage<RepresentativeResponse> representatives(
            @PathVariable long id,
            @RequestParam(required = false) LocalDate asOf,
            @Valid @ModelAttribute PaginationRequest query) {
        return service.representatives(id, asOf, query);
    }

    @PostMapping("/household-books/{id}/representative-changes")
    @ResponseStatus(HttpStatus.CREATED)
    public RepresentativeResponse changeRepresentative(
            @PathVariable long id, @Valid @RequestBody ChangeRepresentativeRequest input) {
        return service.changeRepresentative(id, input);
    }

    @PostMapping("/household-books/{id}/splits")
    @ResponseStatus(HttpStatus.CREATED)
    public SplitHouseholdResponse split(
            @PathVariable long id, @Valid @RequestBody SplitHouseholdRequest input) {
        return service.split(id, input);
    }

    @GetMapping("/residents")
    public ApiPage<ResidentSummaryResponse> residents(
            @Valid @ModelAttribute ResidentSearchRequest query) {
        return service.residents(query);
    }

    @GetMapping("/residents/{id}")
    public ResidentResponse resident(@PathVariable long id) {
        return service.resident(id);
    }

    @PostMapping("/household-books/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public AddMemberResponse addMember(
            @PathVariable long id, @Valid @RequestBody AddMemberRequest input) {
        return service.addMember(id, input);
    }

    @PatchMapping("/residents/{id}")
    public ResidentResponse editResident(
            @PathVariable long id, @Valid @RequestBody UpdateResidentRequest input) {
        return service.editResident(id, input);
    }

    @PostMapping("/residents/{id}/residency-events")
    @ResponseStatus(HttpStatus.CREATED)
    public ResidencyEventResponse recordEvent(
            @PathVariable long id, @Valid @RequestBody CreateResidencyEventRequest input) {
        return service.recordEvent(id, input);
    }

    @GetMapping("/residency-events")
    public ApiPage<ResidencyEventResponse> eventHistory(
            @Valid @ModelAttribute ResidencyEventSearchRequest query,
            @RequestParam(required = false) LocalDate fromDate,
            @RequestParam(required = false) LocalDate toDate) {
        return service.eventHistory(query, fromDate, toDate);
    }

    @PatchMapping("/residency-events/{id}")
    public ResidencyEventResponse endEvent(
            @PathVariable long id, @Valid @RequestBody EndResidencyEventRequest input) {
        return service.endEvent(id, input);
    }

    @GetMapping("/residency-events/{id}/declaration")
    public org.springframework.http.ResponseEntity<byte[]> declaration(
            @PathVariable long id, @RequestParam(defaultValue = "pdf") String format) {
        return service.declaration(id, format);
    }

    @GetMapping("/residency-reports/roster")
    public org.springframework.http.ResponseEntity<?> roster(
            @RequestParam(required = false) LocalDate asOf,
            @RequestParam(defaultValue = "json") String format,
            @Valid @ModelAttribute RosterSearchRequest query) {
        return service.roster(asOf, format, query);
    }
}
