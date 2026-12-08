package congnghephanmem.backend.controller;

import congnghephanmem.backend.dto.Input;
import congnghephanmem.backend.service.ResidencyService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.Map;

@RestController
public class ResidencyController {
    private final ResidencyService service;

    public ResidencyController(ResidencyService service) {
        this.service = service;
    }

    @GetMapping("/apartments")
    public Object apartments(@RequestParam Map<String, String> query) {
        return service.apartments(query);
    }

    @GetMapping("/apartments/{id}")
    public Object apartment(@PathVariable long id) {
        return service.apartment(id);
    }

    @PostMapping("/apartments")
    @ResponseStatus(HttpStatus.CREATED)
    public Object createApartment(@RequestBody Input input) {
        return service.createApartment(input);
    }

    @PatchMapping("/apartments/{id}")
    public Object editApartment(@PathVariable long id, @RequestBody Input input) {
        return service.editApartment(id,input);
    }

    @GetMapping("/apartments/{id}/household-books")
    public Object books(@PathVariable long id, @RequestParam Map<String, String> query) {
        return service.books(id,query);
    }

    @GetMapping("/household-books/{id}")
    public Object book(@PathVariable long id, @RequestParam(required=false) LocalDate asOf) {
        return service.book(id,asOf);
    }

    @PostMapping("/apartments/{id}/household-books")
    @ResponseStatus(HttpStatus.CREATED)
    public Object createBook(@PathVariable long id, @RequestBody Input input) {
        return service.createBook(id,input);
    }

    @PatchMapping("/household-books/{id}")
    public Object editBook(@PathVariable long id, @RequestBody Input input) {
        return service.editBook(id,input);
    }

    @GetMapping("/apartments/{id}/representatives")
    public Object representatives(@PathVariable long id, @RequestParam(required=false) LocalDate asOf, @RequestParam Map<String, String> query) {
        return service.representatives(id,asOf,query);
    }

    @PostMapping("/household-books/{id}/representative-changes")
    @ResponseStatus(HttpStatus.CREATED)
    public Object changeRepresentative(@PathVariable long id, @RequestBody Input input) {
        return service.changeRepresentative(id,input);
    }

    @PostMapping("/household-books/{id}/splits")
    @ResponseStatus(HttpStatus.CREATED)
    public Object split(@PathVariable long id, @RequestBody Input input) {
        return service.split(id,input);
    }

    @GetMapping("/residents")
    public Object residents(@RequestParam Map<String, String> query) {
        return service.residents(query);
    }

    @GetMapping("/residents/{id}")
    public Object resident(@PathVariable long id) {
        return service.resident(id);
    }

    @PostMapping("/household-books/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public Object addMember(@PathVariable long id, @RequestBody Input input) {
        return service.addMember(id,input);
    }

    @PatchMapping("/residents/{id}")
    public Object editResident(@PathVariable long id, @RequestBody Input input) {
        return service.editResident(id,input);
    }

    @PostMapping("/residents/{id}/residency-events")
    @ResponseStatus(HttpStatus.CREATED)
    public Object recordEvent(@PathVariable long id, @RequestBody Input input) {
        return service.recordEvent(id,input);
    }

    @GetMapping("/residency-events")
    public Object eventHistory(@RequestParam Map<String, String> query, @RequestParam(required=false) LocalDate fromDate, @RequestParam(required=false) LocalDate toDate) {
        return service.eventHistory(query,fromDate,toDate);
    }

    @PatchMapping("/residency-events/{id}")
    public Object endEvent(@PathVariable long id, @RequestBody Input input) {
        return service.endEvent(id,input);
    }

    @GetMapping("/residency-events/{id}/declaration")
    public Object declaration(@PathVariable long id, @RequestParam(defaultValue="pdf") String format) {
        return service.declaration(id,format);
    }

    @GetMapping("/residency-reports/roster")
    public Object roster(@RequestParam(required=false) LocalDate asOf, @RequestParam(defaultValue="json") String format, @RequestParam Map<String, String> query) {
        return service.roster(asOf,format,query);
    }
}
